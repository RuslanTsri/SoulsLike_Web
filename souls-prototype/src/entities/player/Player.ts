import {
    Mesh, MeshBuilder, Scene,
    Vector3, ArcRotateCamera, Ray,
    Tools, Color4, ParticleSystem, Texture,
 //   StandardMaterial, Color3
} from "@babylonjs/core";

import { InputManager } from "../../core/InputManager";
import { AssetManager } from "../../core/AssetManager";
import { CharacterStats } from "../base/CharacterStats";
import { Weapon } from "../items/Weapon";
import { WeaponType } from "../items/WeaponData";
import { Warrior } from "../classes/Warrior";
import { FallDamage } from "./Damage/FallDamage";
import { EventManager } from "../../core/EventManager";

import { PlayerAnimator } from "./Animation/PlayerAnimator";
import { EquipmentManager } from "./equipment/EquipmentManager";
import { GripType } from "./equipment/WeaponEquipper";

export class Player {
    public mesh!: Mesh;
    public cameraTarget!: Mesh;
    public stats: CharacterStats;
    public weapon!: Weapon;

    public isAttacking = false;
    public isTargeting = false;

    private scene: Scene;
    private inputManager: InputManager;
    public isDead: boolean = false;
    private isRolling = false;
    private isJumping = false;
    private isExhausted = false;
    private rollStartTime = 0;

    private walkSpeed = 0.05;
    private runSpeed = 0.10;

    private verticalVelocity = 0;
    private gravity = -0.007    ;

    private isGrounded = false;
    private readonly MAX_SLOPE_ANGLE = 50;

    private lockedMomentum = Vector3.Zero();
    private lastMoveDirection = new Vector3(0, 0, 1);

    private modelRoot: Mesh | null = null;

    public animator!: PlayerAnimator;
    public equipment!: EquipmentManager;

    // --- ЗМІННІ ДЛЯ КОМБО ТА УРОНУ ---
    public comboStep = 0;
    private queuedNextAttack = false;
    private hitTargets: Set<string> = new Set();

    constructor(scene: Scene, inputManager: InputManager) {
        this.scene = scene;
        this.inputManager = inputManager;
        this.stats = new Warrior("Путник Пустоши");
        this.setupPhysicsMesh();
        this.loadGraphics();
        this.setupInputs();

        EventManager.on("enemy_killed", (expAmount: number) => {
            this.stats.addExp(expAmount);
        });
    }

    public takeDamage(damageObj: any): void {
        if (this.isDead) return;
        const incomingDamage = damageObj.amount !== undefined ? damageObj.amount : damageObj;
        this.stats.currentHp -= incomingDamage;
        this.stats.currentHp = Math.max(0, this.stats.currentHp);
        if (this.stats.currentHp === 0 && !this.isDead) {
            this.isDead = true;
            this.die();
        }
    }

    private die(): void {
        console.log("💀 Гравець помер!");

        this.lockedMomentum = Vector3.Zero();
        this.animator.base.playDeath();
        EventManager.emit("player_death");

        const particleSystem = new ParticleSystem("deathParticles", 2000, this.scene);
        particleSystem.particleTexture = new Texture("https://playground.babylonjs.com/textures/flare.png", this.scene);
        particleSystem.emitter = this.mesh.position.clone();
        particleSystem.minEmitBox = new Vector3(-0.5, 0, -0.5);
        particleSystem.maxEmitBox = new Vector3(0.5, 2, 0.5);
        particleSystem.direction1 = new Vector3(-1, 2, -1);
        particleSystem.direction2 = new Vector3(1, 4, 1);
        particleSystem.color1 = new Color4(0.8, 0.1, 0.1, 1.0);
        particleSystem.color2 = new Color4(0.2, 0.2, 0.2, 1.0);
        particleSystem.colorDead = new Color4(0, 0, 0, 0.0);
        particleSystem.minSize = 0.05;
        particleSystem.maxSize = 0.2;
        particleSystem.minLifeTime = 1.0;
        particleSystem.maxLifeTime = 2.5;
        particleSystem.emitRate = 500;
        particleSystem.gravity = new Vector3(0, 1.5, 0);

        particleSystem.start();

        setTimeout(() => {
            particleSystem.stop();
            this.mesh.setEnabled(false);
        }, 1500);
    }

    private setupPhysicsMesh() {
        this.mesh = MeshBuilder.CreateBox("player_physics", {height: 2, width: 1, depth: 1}, this.scene);
        this.mesh.position.y = 5;
        this.mesh.isVisible = false;
        this.mesh.checkCollisions = true;
        this.mesh.ellipsoid = new Vector3(0.45, 0.95, 0.45);

        this.cameraTarget = MeshBuilder.CreateBox("cameraTarget", {size: 0.1}, this.scene);
        this.cameraTarget.parent = this.mesh;
        this.cameraTarget.position.y = 0.5;
        this.cameraTarget.isVisible = false;

        this.weapon = new Weapon(this.scene, this.mesh, {
            name: "Одноручний Ржавий Меч",
            type: WeaponType.SWORD,
            damage: 45,
            staminaCost: 15,
            attackSpeed: 800,
            range: 0
        });
    }

    private loadGraphics() {
        const modelData = AssetManager.instantiateModel("PlayerModel");

        if (!modelData) {
            console.error("❌ Не вдалося отримати PlayerModel з кешу!");
            return;
        }

        this.modelRoot = modelData.rootMesh;
        this.modelRoot.parent = this.mesh;
        this.modelRoot.position = new Vector3(0, -1, 0);
        this.modelRoot.rotation = new Vector3(0, Math.PI, 0);

        this.animator = new PlayerAnimator(this.scene, modelData.animationGroups);
        this.animator.base.playIdle();

        this.equipment = new EquipmentManager(this.modelRoot, this.animator);
        this.equipment.equipMainWeapon(this.weapon, GripType.ONE_HANDED_RIGHT);
    }

    private setupInputs() {
        this.inputManager.onRollTrigger = () => {
            if (!this.isRolling && !this.isJumping && !this.isExhausted && this.stats.currentStamina >= 25) {
                this.performRoll();
            }
        };
        this.inputManager.onJumpTrigger = () => {
            if (this.isGrounded && !this.isRolling && !this.isExhausted) this.performJump();
        };

        this.inputManager.onAttackTrigger = () => {
            if (!this.isRolling && !this.isJumping && !this.isExhausted) {
                this.performAttack();
            }
        };
    }

    private checkGround(): { grounded: boolean, slopeAngle: number } {
        const ray = new Ray(this.mesh.position, Vector3.Down(), 1.2);
        const hit = this.scene.pickWithRay(ray, (m) => m.checkCollisions && m !== this.mesh && m !== this.modelRoot);

        if (hit && hit.pickedPoint) {
            const normal = hit.getNormal(true);
            if (normal) {
                const angle = Vector3.GetAngleBetweenVectors(normal, Vector3.Up(), Vector3.Zero());
                const angleDeg = Tools.ToDegrees(angle);

                if (hit.distance <= 1.1) {
                    return { grounded: true, slopeAngle: angleDeg };
                }
            }
        }
        return { grounded: false, slopeAngle: 0 };
    }

    // ==========================================
    // СИСТЕМА КОМБО ТА УРОНУ
    // ==========================================
    private performAttack() {
        const stCost = this.equipment.currentMainHand ? this.equipment.currentMainHand.stats.staminaCost : 10;

        if (this.stats.currentStamina < stCost) return;

        if (this.isAttacking) {
            this.queuedNextAttack = true;
            return;
        }

        this.animator.base.interruptEverything();
        this.startComboStep();
    }

    private startComboStep() {
        this.isAttacking = true;
        this.stats.currentStamina -= 15;

        // Очищаємо пам'ять меча на початку кожного нового змаху
        this.hitTargets.clear();

        const comboAnims = ["New_Slash_1_clone", "New_Slash_3_clone", "New_Slash_4_clone", "New_High_Spin_Attack_1_clone"];
        const currentAnimName = comboAnims[this.comboStep];

        this.animator.combat.playAnimation(currentAnimName, () => {
            if (this.queuedNextAttack && this.comboStep < 3) {
                this.queuedNextAttack = false;
                this.comboStep++;
                this.startComboStep();
            } else {
                this.resetCombo();
            }
        });
    }

    private resetCombo() {
        this.isAttacking = false;
        this.queuedNextAttack = false;
        this.comboStep = 0;
        this.animator.base.playIdle();
    }

    // ЛОГІКА ДУГИ МЕЧА
    private traceSwordArc() {
        if (!this.isAttacking || !this.weapon.tipDebug) return;

        const start = this.weapon.mesh.getAbsolutePosition();
        const end = this.weapon.tipDebug.getAbsolutePosition();

        const direction = end.subtract(start);
        const length = direction.length();

        // НОРМАЛІЗУЄМО (обов'язково!)
        direction.normalize();

        const ray = new Ray(start, direction, length);

        const hit = this.scene.pickWithRay(ray, (m) => m.checkCollisions && m !== this.mesh && m !== this.modelRoot);

        if (hit && hit.hit && hit.pickedMesh) {
            const targetMesh = hit.pickedMesh;

            // Якщо ми ще НЕ били цього ворога під час цього змаху:
            if (!this.hitTargets.has(targetMesh.name)) {
                this.hitTargets.add(targetMesh.name);

                console.log(`🩸 НАНОСИМО ${this.weapon.stats.damage} урону по: ${targetMesh.name}`);

                // 👇 ВИМКНЕНО ВІЗУАЛІЗАЦІЮ ТРАСЕРА (залишено для майбутніх VFX)
                // this.showHitMarker(hit.pickedPoint!);

                // Перевіряємо, чи є у цього меша прив'язана логіка ворога
                if (targetMesh.metadata && targetMesh.metadata.enemyLogic) {
                    // Передаємо урон і назву нашої зброї
                    targetMesh.metadata.enemyLogic.takeDamage(
                        this.weapon.stats.damage,
                        this.weapon.stats.name
                    );
                }
            }
        }
    }

    // private showHitMarker(position: Vector3) {
       // const marker = MeshBuilder.CreateSphere("hitMarker", { diameter: 0.1 }, this.scene);
      //  marker.position = position;
    //    const mat = new StandardMaterial("hitMat", this.scene);
  //      mat.emissiveColor = new Color3(1, 1, 0); // Жовтий спалах
  //      mat.disableLighting = true; // Щоб світилося яскраво
   //     marker.material = mat;

        // Видаляємо маркер через 200 мілісекунд (щоб був як спалах)
  //      setTimeout(() => marker.dispose(), 200);
 //   }
    // ==========================================

    private performRoll() {
        this.stats.currentStamina -= 25;
        this.isRolling = true;
        this.rollStartTime = performance.now();

        let rollDir = Vector3.Zero();
        const camera = this.scene.activeCamera as ArcRotateCamera;

        if (camera) {
            let right = camera.getDirection(Vector3.Right()); right.y = 0; right.normalize();
            let forward = camera.getDirection(Vector3.Forward()); forward.y = 0; forward.normalize();

            const keys = this.inputManager.keys;
            if (keys.KeyW) rollDir.addInPlace(forward);
            if (keys.KeyS) rollDir.subtractInPlace(forward);
            if (keys.KeyA) rollDir.subtractInPlace(right);
            if (keys.KeyD) rollDir.addInPlace(right);
        }

        if (rollDir.length() > 0) {
            rollDir.normalize();
        } else {
            rollDir = this.mesh.getDirection(Vector3.Forward());
            rollDir.y = 0;
            rollDir.normalize();
        }

        this.lockedMomentum = rollDir;
        this.mesh.rotation.y = Math.atan2(this.lockedMomentum.x, this.lockedMomentum.z);

        this.animator.base.playRoll(() => {
            this.isRolling = false;
            if (!this.isAttacking && !this.isJumping) {
                this.animator.base.playIdle();
            }
        });
    }

    private performJump() {
        if (this.stats.currentStamina < 15) return;
        this.stats.currentStamina -= 15;
        this.isJumping = true;
        this.isGrounded = false;

        // 👇 1. ЗМЕНШУЄМО ВИСОТУ СТРИБКА
        // Було 0.25 (дуже високо). Пробуємо 0.15 (або 0.12, якщо хочеш ще нижче)
        this.verticalVelocity = 0.20;

        // 👇 2. ЗМЕНШУЄМО ШВИДКІСТЬ У ПОЛЬОТІ
        // Додаємо множник 0.7 (або 0.5), щоб персонаж не летів вперед так само швидко, як біжить
        this.lockedMomentum = this.lastMoveDirection.scale(this.runSpeed * 0.7);

        // Передаємо callback для переходу в Idle після повного завершення "New_Jump_1"
        this.animator.base.playJump(() => {
            if (!this.isAttacking && !this.isRolling && !this.isJumping) {
                this.animator.base.playIdle();
            }
        });
    }

    public update(camera: ArcRotateCamera) {
        if (this.isDead || !this.animator) return;

        const currentTime = performance.now();

        if (this.isAttacking) {
            this.traceSwordArc();
        }

        const groundInfo = this.checkGround();
        this.isGrounded = groundInfo.grounded;

        const isRunningRequested = this.inputManager.keys.Space && !this.isJumping && !this.isRolling;
        if (!this.inputManager.keys.Space) this.isExhausted = false;

        let isRunning = false;
        if (isRunningRequested && !this.isExhausted && this.stats.currentStamina > 0) {
            isRunning = true;
            this.stats.currentStamina -= 0.35;
            if (this.stats.currentStamina <= 0) {
                this.isExhausted = true;
                isRunning = false;
            }
        }
        if (!this.isRolling && !isRunning) {
            this.stats.currentStamina = Math.min(this.stats.maxStamina, this.stats.currentStamina + 0.2);
        }

        let inputDirection = Vector3.Zero();
        let moveVector = Vector3.Zero();

        if (!this.isRolling) {
            let right = camera.getDirection(Vector3.Right()); right.y = 0; right.normalize();
            let forward = camera.getDirection(Vector3.Forward()); forward.y = 0; forward.normalize();

            const keys = this.inputManager.keys;
            if (keys.KeyW) inputDirection.addInPlace(forward);
            if (keys.KeyS) inputDirection.subtractInPlace(forward);
            if (keys.KeyA) inputDirection.subtractInPlace(right);
            if (keys.KeyD) inputDirection.addInPlace(right);

            if (inputDirection.length() > 0) {
                inputDirection.normalize();
                this.lastMoveDirection = inputDirection.clone();
            }
        }

        if (this.isRolling) {
            const elapsed = currentTime - this.rollStartTime;
            this.mesh.rotation.y = Math.atan2(this.lockedMomentum.x, this.lockedMomentum.z);

            if (elapsed < 150) {
                moveVector = this.lockedMomentum.scale(this.walkSpeed * 1);
            } else if (elapsed < 350) {
                moveVector = this.lockedMomentum.scale(this.walkSpeed * 1);
            } else if (elapsed < 750) {
                moveVector = this.lockedMomentum.scale(this.walkSpeed * 1);
            } else {
                moveVector = this.lockedMomentum.scale(this.walkSpeed * 0.1);
            }
        } else if (this.isJumping) {
            moveVector = this.lockedMomentum;
        } else {
            let speed = isRunning ? this.runSpeed : this.walkSpeed;
            if (inputDirection.length() > 0) {
                moveVector = inputDirection.scale(speed);
                const targetAngle = Math.atan2(inputDirection.x, inputDirection.z);

                if (!this.isTargeting) {
                    let diff = targetAngle - this.mesh.rotation.y;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    this.mesh.rotation.y += diff * 0.15;
                }
            }
        }
        const engine = this.scene.getEngine();
        const deltaTime = engine.getDeltaTime() / 1000;

        // Дозволяємо рух, якщо ми не в перекаті або атаці.
        if (this.modelRoot && !this.isAttacking && !this.isRolling && !this.isJumping) {
            const isMoving = inputDirection.length() > 0;

            if (isMoving) {
                this.animator.base.interruptEverything();

                if (this.isTargeting) {
                    this.animator.combat.playTargetWalk(this.inputManager.keys, isRunning);
                } else {
                    this.animator.base.playMovement(isRunning);
                }
            } else {
                this.animator.base.updateIdle(deltaTime);
            }
        }

        if (this.isGrounded && !this.isJumping) {
            if (groundInfo.slopeAngle <= this.MAX_SLOPE_ANGLE) {
                this.verticalVelocity = -0.01;
            } else {
                this.verticalVelocity += this.gravity;
            }
        } else {
            this.verticalVelocity += this.gravity;
        }

        moveVector.y = this.verticalVelocity;

        const beforeY = this.mesh.position.y;
        this.mesh.moveWithCollisions(moveVector);
        const afterY = this.mesh.position.y;

        // ПЕРЕВІРКА ПРИЗЕМЛЕННЯ (ФІЗИКА)
        if (this.verticalVelocity < 0 && Math.abs(afterY - beforeY) < 0.001) {
            if (this.verticalVelocity < -0.5) {
                const damageAmount = Math.abs(this.verticalVelocity) * 100;
                this.takeDamage(new FallDamage(Math.round(damageAmount)));
            }

            this.verticalVelocity = -0.01;

            if (this.isJumping) {
                // 👇 Знімаємо статус стрибка, щойно торкнулися землі.
                // Оскільки "New_Jump_1" містить власне рекавері, ми не викликаємо playLand.
                // Анімація спокійно дограє своє приземлення, АБО гравець може її скасувати рухом (W/A/S/D).
                this.isJumping = false;
            }
        }
    }
}