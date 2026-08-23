// src/core/Game.ts
import {
    Engine, Scene, Vector3, HemisphericLight, Color4, RecastJSPlugin, Mesh, ArcRotateCamera, KeyboardEventTypes
} from "@babylonjs/core";
import * as GUI from "@babylonjs/gui";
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
import { PauseMenu } from "../screens/PauseMenu";
import { InventoryUI } from "../screens/InventoryUI"; // Імпорт нового UI
import { StatsUI } from "../screens/StatsUI";
import { SaveManager } from "./SaveManager";
import { StateMachine, type GameState } from "../fsm/StateMachine";

export class Game {
    private engine: Engine;
    public scene: Scene;

    public player!: Player;
    private inputManager: InputManager;
    private ui!: UIManager;
    private cameraManager!: CameraManager;

    private enemies: Enemy[] = [];
    private currentTarget: Enemy | null = null;
    public navPlugin!: RecastJSPlugin;

    private myCharacters: CharacterStats[] = [];

    // Керування потоком гри (INTRO -> MAIN_MENU -> CHARACTER_SELECT -> GAMEPLAY)
    private stateMachine: StateMachine;
    private menuManager!: MenuManager;
    private pendingCharacter: CharacterStats | null = null;

    // Пауза та Інтерфейси
    public isPaused: boolean = false;
    private pauseMenu!: PauseMenu;
    private inventoryUI!: InventoryUI; // Додано InventoryUI
    private statsUI!: StatsUI;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);
        this.scene.clearColor = new Color4(0, 0, 0, 1);

        this.inputManager = new InputManager();
        AssetManager.init(this.scene);

        this.stateMachine = new StateMachine((newState) => this.onGameStateChange(newState));

        // Завантажуємо збережених персонажів (якщо вони є) з localStorage
        this.myCharacters = SaveManager.loadCharacters();

        // Зберігаємо прогрес перед закриттям/перезавантаженням сторінки
        window.addEventListener("beforeunload", () => {
            SaveManager.saveCharacters(this.myCharacters);
        });

        new ArcRotateCamera("MenuCamera", Math.PI / 2, Math.PI / 2.5, 6, Vector3.Zero(), this.scene);
        const menuLight = new HemisphericLight("MenuLight", new Vector3(0, 1, 0), this.scene);
        menuLight.intensity = 1.2;

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        this.preloadAssets().then(() => {
            // StateMachine стартує вже в стані 'INTRO', тому викликаємо обробник
            // напряму — setState('INTRO') був би холостим (те саме значення = no-op).
            this.onGameStateChange(this.stateMachine.currentState);
        });
    }

    private async preloadAssets() {
        console.log("⏳ Прелоад ассетів...");
        await AssetManager.loadAsset("PlayerModel", "/models/", "Base_Model_New.glb");
        await AssetManager.loadAsset("RustySword", "/models/weapon/one_hand_swords/", "default_sword.glb");
        await AssetManager.loadAsset("Mannequin", "/models/", "Mannequin_F.glb");
    }

    /** Єдина точка, що реагує на переходи глобального стану гри. */
    private onGameStateChange(state: GameState): void {
        switch (state) {
            case 'INTRO':
                this.menuManager = new MenuManager();
                this.menuManager.showIntro(() => {
                    this.stateMachine.setState('MAIN_MENU');
                });
                break;

            case 'MAIN_MENU':
                this.menuManager.showMainMenu(() => {
                    this.stateMachine.setState('CHARACTER_SELECT');
                });
                break;

            case 'CHARACTER_SELECT': {
                const charScreen = new CharacterSelectScreen(this.scene, (selectedChar) => {
                    this.pendingCharacter = selectedChar;
                    this.stateMachine.setState('GAMEPLAY');
                });
                charScreen.init(this.myCharacters);
                break;
            }

            case 'GAMEPLAY':
                if (this.pendingCharacter) {
                    this.startGameplay(this.pendingCharacter);
                }
                break;
        }
    }

    private async startGameplay(selectedCharacter: CharacterStats) {
        console.log(`⚔️ Початок гри за: ${selectedCharacter.name} (${selectedCharacter.charClass})`);

        this.scene.meshes.forEach(m => m.dispose());
        this.scene.lights.forEach(l => l.dispose());
        this.scene.cameras.forEach(c => c.dispose());

        this.scene.clearColor = new Color4(1, 1, 1, 1);

        this.setupEnvironment();

        this.player = new Player(this.scene, this.inputManager);
        this.player.stats = selectedCharacter;

        this.cameraManager = new CameraManager(this.scene, this.engine, this.player);
        this.ui = new UIManager(this.player);

        // Ініціалізація інтерфейсів
        const pauseAdt = GUI.AdvancedDynamicTexture.CreateFullscreenUI("PauseUI");
        this.pauseMenu = new PauseMenu(pauseAdt);

        this.inventoryUI = new InventoryUI();
        this.inventoryUI.init(); // Генеруємо DOM елементи
        this.statsUI = new StatsUI();
        this.statsUI.init(); // Генеруємо DOM для статів

        // Обробник клавіш (ESC та I)
        this.scene.onKeyboardObservable.add((kbInfo) => {
            if (kbInfo.type === KeyboardEventTypes.KEYDOWN) {
                if (kbInfo.event.code === "Escape") {
                    // Якщо відкритий інвентар - закриваємо його, інакше викликаємо меню паузи
                    if (this.inventoryUI.isVisible) {
                        this.toggleInventory();
                    } else {
                        this.togglePause();
                    }
                }

                if (kbInfo.event.code === "KeyI") {
                    // Клавіша I (Ш) відкриває/закриває інвентар
                    if (!this.isPaused || this.inventoryUI.isVisible) {
                        this.toggleInventory();
                    }
                }
            }
        });

        this.setupTargeting();
        this.setupEvents();

        await this.initNavMesh();

        this.addEnemy("Dummy", new Vector3(35, 1, 35));
        this.addEnemy("Dummy", new Vector3(40, 1, 38));

        this.startLoop();
    }

    private togglePause() {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.engine.exitPointerlock();
            SaveManager.saveCharacters(this.myCharacters);
            this.pauseMenu.show(
                () => this.togglePause(), // Відновити
                () => this.toggleInventory(), // Інвентар
                () => this.toggleStats(), // Характеристики
                () => window.location.reload() // Вихід
            );
        } else {
            this.pauseMenu.hide();
        }
    }
    private toggleStats() {
        if (this.statsUI.isVisible) {
            this.statsUI.hide();
            this.isPaused = false;
            this.togglePause(); // Повертаємось у меню паузи
        } else {
            this.pauseMenu.hide();
            this.statsUI.show(this.player.stats, () => {
                this.toggleStats();
            });
            this.isPaused = true;
            this.engine.exitPointerlock();
        }
    }
    private toggleInventory() {
        if (this.inventoryUI.isVisible) {
            this.inventoryUI.hide();

            // Після закриття інвентарю перевіряємо, звідки ми його відкрили.
            // Поки що просто повертаємося до гри (знімаємо паузу).
            this.isPaused = false;

        } else {
            // Відкриваємо інвентар
            this.inventoryUI.show(this.player, () => {
                // Цей код виконається, коли гравець натисне кнопку "X" в інвентарі
                this.toggleInventory();

                // Якщо ми викликали інвентар з меню паузи, можемо повернутися туди
                // this.togglePause();
            });
            this.isPaused = true;
            this.engine.exitPointerlock();
        }
    }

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
            SaveManager.saveCharacters(this.myCharacters);
        });
    }

    private respawnPlayer(): void {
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

            this.cameraManager.setLockTarget(this.currentTarget);
        };
    }

    private startLoop() {
        this.scene.onBeforeRenderObservable.add(() => {
            if (this.isPaused) return;

            const deltaTime = this.engine.getDeltaTime();

            this.cameraManager.update();
            this.player.update(this.cameraManager.camera);
            this.ui.update();

            for (const enemy of this.enemies) {
                enemy.update(this.player, deltaTime);
            }

            // Реальне нанесення урону від гравця обробляється в Player.traceSwordArc()
            // (промінь від основи меча до кінчика, з дедублікацією ударів через hitTargets).
            // Тут ми лише стежимо, чи не помер наш заблокований (targeted) ворог,
            // щоб вчасно зняти замок камери та скинути прицілювання.
            if (this.currentTarget && this.currentTarget.isDead) {
                this.currentTarget.setTargeted(false);
                this.currentTarget = null;
                this.player.isTargeting = false;
                this.cameraManager.setLockTarget(null);
            }

            const lava = this.scene.getMeshByName("LavaZone");
            if (lava && this.player.mesh.intersectsMesh(lava, false)) {
                const pushDir = this.player.mesh.position.subtract(lava.position).normalize();
                this.player.takeDamage(new Damage(1, DamageType.PHYSICAL, pushDir, 0.05));
            }
        });
    }
}