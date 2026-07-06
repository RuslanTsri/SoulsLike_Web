import {
    Engine, Scene, Vector3, HemisphericLight, Color4, RecastJSPlugin, Mesh, ArcRotateCamera
} from "@babylonjs/core";
import { Player } from "../entities/player/Player";
import { InputManager } from "./InputManager";
import { Arena } from "../world/Arena";
import { UIManager } from "./UIManager";
import recast from "recast-detour";
import { Dummy } from "../entities/npc/Dummy";
import { Enemy } from "../entities/npc/Enemy";
import { CameraManager } from "./CameraManager";
import { Damage, DamageType } from "../entities/player/Damage/Damage";
import { EventManager } from "./EventManager";
import { AssetManager } from "./AssetManager";
import { MenuManager } from "./MenuManager";
import { CharacterSelectScreen } from "../screens/CharacterSelectScreen";
import { CharacterStats } from "../entities/base/CharacterStats";

export class Game {
    private engine: Engine;
    public scene: Scene;

    public player!: Player;
    private inputManager: InputManager;
    private ui!: UIManager;
    private cameraManager!: CameraManager;

    private enemies: Enemy[] = [];
    private currentTarget: Enemy | null = null;
    private hasHitThisAttack = false;
    public navPlugin!: RecastJSPlugin;

    // Збережені персонажі гравця
    private myCharacters: CharacterStats[] = [];

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.clearColor = new Color4(0, 0, 0, 1); // Чорний фон для меню

        this.inputManager = new InputManager();
        AssetManager.init(this.scene);

        // Камера для меню та екрану вибору
        new ArcRotateCamera("MenuCamera", Math.PI / 2, Math.PI / 2.5, 6, Vector3.Zero(), this.scene);
        // Світло для меню
        const menuLight = new HemisphericLight("MenuLight", new Vector3(0, 1, 0), this.scene);
        menuLight.intensity = 1.2;

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        // Завантажуємо ассети ДО показу меню, щоб уникнути фризів при створенні персонажа
        this.preloadAssets().then(() => {
            this.startMenuFlow();
        });
    }
    private async preloadAssets() {
        console.log("⏳ Прелоад ассетів...");
        await AssetManager.loadAsset("PlayerModel", "/models/", "Base_Model_New.glb");
        await AssetManager.loadAsset("RustySword", "/models/weapon/one_hand_swords/", "default_sword.glb");
        await AssetManager.loadAsset("Mannequin", "/models/", "Mannequin_F.glb");
    }

    private startMenuFlow() {
        const menuManager = new MenuManager();

        menuManager.showIntro(() => {
            menuManager.showMainMenu(() => {
                const charScreen = new CharacterSelectScreen(this.scene, (selectedChar) => {
                    this.startGameplay(selectedChar);
                });
                charScreen.init(this.myCharacters);
            });
        });
    }
    private async startGameplay(selectedCharacter: CharacterStats) {
        console.log(`⚔️ Початок гри за: ${selectedCharacter.name} (${selectedCharacter.charClass})`);

        // Очищаємо сцену від об'єктів меню (світло та камеру меню)
        this.scene.meshes.forEach(m => m.dispose());
        this.scene.lights.forEach(l => l.dispose());
        this.scene.cameras.forEach(c => c.dispose());

        this.scene.clearColor = new Color4(1, 1, 1, 1); // Колір арени

        this.setupEnvironment();

        this.player = new Player(this.scene, this.inputManager);
        this.player.stats = selectedCharacter; // Присвоюємо обрані стати гравцю

        this.cameraManager = new CameraManager(this.scene, this.engine, this.player);
        this.ui = new UIManager(this.player);

        this.setupTargeting();
        this.setupEvents();

        await this.initNavMesh();

        this.addEnemy("Dummy", new Vector3(35, 1, 35));
        this.addEnemy("Dummy", new Vector3(40, 1, 38));

        this.startLoop();
    }
    // НОВИЙ МЕТОД: Послідовне завантаження гри

    private async initNavMesh() {
        const recastInstance = await (recast as any).call(window);
        this.navPlugin = new RecastJSPlugin(recastInstance);

        const parameters = {
            cs: 0.2, ch: 0.2, walkableSlopeAngle: 35,
            walkableHeight: 2.0, walkableClimb: 1, walkableRadius: 1,
            maxEdgeLen: 12, maxSimplificationError: 1.3,
            minRegionArea: 8, mergeRegionArea: 20,
            maxVertsPerPoly: 6, detailSampleDist: 6, detailSampleMaxError: 1,
        };

        const staticMeshes = this.scene.meshes.filter(m =>
            m instanceof Mesh &&
            m.checkCollisions &&
            !m.name.includes("player") &&
            !m.name.includes("dummy") &&
            !m.name.includes("visual")
        ) as Mesh[];

        this.navPlugin.createNavMesh(staticMeshes, parameters);
    }

    private setupEvents(): void {
        EventManager.on("player_death", () => {
            this.ui.showDeathScreen(() => this.respawnPlayer());
        });

        EventManager.on("level_up", (newLevel: number) => {
            this.ui.showLevelUp(newLevel);
        });
    }

    private respawnPlayer(): void {
        console.log("🔄 Респавн гравця...");

        this.player.isDead = false;
        this.player.stats.currentHp = this.player.stats.maxHp;

        this.player.mesh.position = new Vector3(0, 1, 0);

        this.player.mesh.setEnabled(true);
        this.player.mesh.isVisible = false;

        this.ui.update();

        for (const enemy of this.enemies) {
            if (enemy.isDead) {
                enemy.isDead = false;
                enemy.currentHp = enemy.maxHp;
                enemy.mesh.setEnabled(true);
                if (enemy.brain) enemy.brain.currentState = "IDLE";
            }
        }
    }

    public addEnemy(type: "Dummy", position: Vector3) {
        let newEnemy: Enemy;
        if (type === "Dummy") {
            newEnemy = new Dummy(this.scene, position, this.ui, this.navPlugin);
        } else {
            return;
        }
        this.enemies.push(newEnemy);
        return newEnemy;
    }

    private setupEnvironment(): void {
        const light = new HemisphericLight("light", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        new Arena(this.scene);
    }

    private setupTargeting() {
        this.inputManager.onTargetLockTrigger = () => {
            if (this.currentTarget) {
                this.currentTarget.setTargeted(false);
                this.currentTarget = null;

                // НОВЕ: Кажемо гравцю, що ціль втрачено (перехід у звичайний рух)
                this.player.isTargeting = false;
            } else {
                let bestTarget: Enemy | null = null;
                let minDistance = 30;

                const cam = this.cameraManager.camera;
                const camForward = cam.getDirection(Vector3.Forward()).normalize();

                for (const enemy of this.enemies) {
                    if (enemy.currentHp <= 0) continue;

                    const dist = Vector3.Distance(this.player.mesh.position, enemy.mesh.position);
                    if (dist > minDistance) continue;

                    const dirToEnemy = enemy.mesh.position.subtract(cam.position).normalize();
                    const dotProduct = Vector3.Dot(camForward, dirToEnemy);

                    if (dotProduct > 0.4) {
                        minDistance = dist;
                        bestTarget = enemy;
                    }
                }

                this.currentTarget = bestTarget;
                if (this.currentTarget) {
                    this.currentTarget.setTargeted(true);

                    // НОВЕ: Кажемо гравцю, що ціль захоплено (вмикаємо бойову ходьбу!)
                    this.player.isTargeting = true;
                }
            }

            this.cameraManager.setLockTarget(this.currentTarget);
        };

        this.inputManager.onTargetSwitchTrigger = () => {
            if (!this.currentTarget) return;

            const cam = this.cameraManager.camera;
            const camForward = cam.getDirection(Vector3.Forward()).normalize();

            const validTargets = this.enemies.filter(e => {
                if (e.currentHp <= 0) return false;
                if (Vector3.Distance(this.player.mesh.position, e.mesh.position) > 20) return false;

                const dirToEnemy = e.mesh.position.subtract(cam.position).normalize();
                return Vector3.Dot(camForward, dirToEnemy) > 0.4;
            });

            if (validTargets.length < 2) return;

            const currentIndex = validTargets.indexOf(this.currentTarget);
            let nextIndex = currentIndex + 1;
            if (nextIndex >= validTargets.length) nextIndex = 0;

            this.currentTarget.setTargeted(false);
            this.currentTarget = validTargets[nextIndex];
            this.currentTarget.setTargeted(true);

            // Тут isTargeting вже true, тому міняти його не треба

            this.cameraManager.setLockTarget(this.currentTarget);
        };
    }

    private startLoop() {
        // Зберігаємо номер удару, щоб знати, коли скидати хітбокс
        let lastStep = -1

        this.scene.onBeforeRenderObservable.add(() => {
            const deltaTime = this.engine.getDeltaTime();

            this.cameraManager.update();
            this.player.update(this.cameraManager.camera);
            this.ui.update();

            for (const enemy of this.enemies) {
                enemy.update(this.player, deltaTime);
            }

            // ==========================================
            // ЛОГІКА НАНЕСЕННЯ ШКОДИ (ПІД КОМБО)
            // ==========================================
            if (this.player.isAttacking) {
                // Скидаємо хітбокс, якщо перейшли до наступного удару в серії
                if (lastStep !== this.player.comboStep) {
                    this.hasHitThisAttack = false;
                    lastStep = this.player.comboStep;
                    console.log(`🎯 Новий хітбокс для удару №${lastStep}`);
                }

                for (const enemy of this.enemies) {
                    if (!enemy.isDead && !this.hasHitThisAttack) {
                        // Перевіряємо зіткнення меча з ворогом
                        if (this.player.weapon.mesh.intersectsMesh(enemy.mesh, true)) {
                            this.hasHitThisAttack = true;

                            enemy.takeDamage(
                                this.player.weapon.stats.damage,
                                this.player.weapon.stats.name
                            );

                            if (enemy.currentHp <= 0 && !enemy.isDead) {
                                enemy.isDead = true;
                                this.player.stats.addExp(enemy.expReward);

                                if (this.currentTarget === enemy) {
                                    this.currentTarget.setTargeted(false);
                                    this.currentTarget = null;
                                    this.player.isTargeting = false;
                                    this.cameraManager.setLockTarget(null);
                                }
                            }
                        }
                    }
                }
            } else {
                this.hasHitThisAttack = false;
                lastStep = -1;
            }

            // ЗОНА ЛАВИ (залишаємо без змін)
            const lava = this.scene.getMeshByName("LavaZone");
            if (lava && this.player.mesh.intersectsMesh(lava, false)) {
                const pushDir = this.player.mesh.position.subtract(lava.position).normalize();
                this.player.takeDamage(new Damage(1, DamageType.PHYSICAL, pushDir, 0.05));
            }
        });

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }

}