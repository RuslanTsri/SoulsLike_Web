import { Vector3, StandardMaterial, Color3, Ray } from "@babylonjs/core";
import { EnemyBrain, AIState } from "./EnemyBrain";
import { Player } from "../../player/Player";
import { EnemyDamage } from "../../player/Damage/EnemyDamage";
import { VisionSensor } from "./VisionSensor";

export class SoulsMeleeBrain extends EnemyBrain {
    private vision: VisionSensor;
    public canRoll: boolean;

    private isAttackingVisual = false;
    private attackStartTime = 0;
    private lastAttackTime = 0;

    private stateTimer = 0;
    private strafeDirection = 1;
    private lastDodgeTime = 0;
    private lastRollTime = 0;
    private rollDirection = Vector3.Zero();

    private verticalVelocity = 0;
    private readonly GRAVITY = -0.015;
    private currentMoveStep = Vector3.Zero();

    private lastPathCalcTime = 0;
    private currentPath: Vector3[] = [];

    // 👇 НОВЕ: Змінна для відстеження змін здоров'я
    private lastHp: number = -1;

    constructor(owner: any, canRoll: boolean = false) {
        super(owner);
        this.vision = new VisionSensor(this.owner, 15, 2.0, 0.5);
        this.canRoll = canRoll;
    }

    public update(player: Player, deltaTime: number): void {
        if (this.owner.currentHp <= 0) {
            this.currentState = AIState.DEAD;
            return;
        }

        // Ініціалізуємо ХП при першому апдейті
        if (this.lastHp === -1) {
            this.lastHp = this.owner.currentHp;
        }

        // 👇 НОВЕ: Перевірка на отримання урону ("Агр" при ударі в спину)
        if (this.owner.currentHp < this.lastHp) {
            this.lastHp = this.owner.currentHp; // Оновлюємо збережене значення

            // Якщо ворог стояв і не бачив гравця, але отримав урон — миттєво агриться
            if (this.currentState === AIState.IDLE) {
                this.currentState = AIState.CHASE;
                console.log(`💢 [${this.owner.npcName}] отримав несподіваний удар і переходить у напад!`);

                // Миттєво повертаємо його лицем до гравця, щоб він не тупив
                const dirToPlayer = player.mesh.position.subtract(this.owner.mesh.position);
                dirToPlayer.y = 0;
                dirToPlayer.normalize();
                this.owner.mesh.rotation.y = Math.atan2(dirToPlayer.x, dirToPlayer.z);
            }
        }

        this.currentMoveStep.setAll(0);
        this.handleWeaponAnimation(deltaTime);

        const dist = Vector3.Distance(this.owner.mesh.position, player.mesh.position);
        const weaponRange = this.owner.weapon.stats.range;
        const now = performance.now();

        let isDoingHardAnimation = false;

        if (this.currentState === AIState.ROLL) {
            this.performRoll(deltaTime, now);
            isDoingHardAnimation = true;
        } else if (this.currentState === AIState.DODGE) {
            this.performDodge(player, deltaTime, now);
            isDoingHardAnimation = true;
        }

        if (!isDoingHardAnimation) {
            const canDetectPlayer = this.vision.canDetect(player);

            if (this.canRoll &&
                this.currentState !== AIState.IDLE &&
                player.isAttacking &&
                dist <= weaponRange * 2.5 &&
                now - this.lastRollTime > 4000) {

                if (Math.random() > 0.3) {
                    this.startRoll(player, now);
                }
            } else {
                switch (this.currentState) {
                    case AIState.IDLE:
                        if (canDetectPlayer) this.currentState = AIState.CHASE;
                        break;

                    case AIState.CHASE:
                        // Якщо гравець втік дуже далеко — скидаємо агро (навіть якщо ми отримали урон раніше)
                        if (dist > this.vision.detectionRange + 5) {
                            this.currentState = AIState.IDLE;
                            break;
                        }

                        if (dist < 1.5 && now - this.lastDodgeTime > 3000 && !this.canRoll) {
                            this.startDodge(now);
                        }
                        else if (dist <= weaponRange * 2.5 && dist > weaponRange) {
                            if (this.isSafeToStrafe(player)) {
                                this.currentState = AIState.STRAFE;
                                this.stateTimer = now + 1000 + Math.random() * 2000;
                                this.strafeDirection = Math.random() > 0.5 ? 1 : -1;
                            } else {
                                this.moveTowards(player.mesh.position, deltaTime, 0.004);
                            }
                        }
                        else if (dist <= weaponRange) {
                            this.currentState = AIState.ATTACK;
                        }
                        else {
                            this.moveTowards(player.mesh.position, deltaTime, 0.006);
                        }
                        break;

                    case AIState.STRAFE:
                        if (!this.isSafeToStrafe(player)) {
                            this.currentState = AIState.CHASE;
                            break;
                        }

                        this.performStrafe(player, deltaTime);
                        if (now > this.stateTimer || dist > weaponRange * 3) {
                            this.currentState = AIState.CHASE;
                        } else if (dist <= weaponRange) {
                            this.currentState = AIState.ATTACK;
                        }
                        break;

                    case AIState.ATTACK:
                        if (dist > weaponRange * 1.2) {
                            this.currentState = AIState.CHASE;
                        } else {
                            this.tryAttack(player);
                        }
                        break;
                }
            }
        }

        // Застосування руху та гравітації
        this.verticalVelocity += this.GRAVITY;
        this.currentMoveStep.y = this.verticalVelocity;

        const beforeY = this.owner.mesh.position.y;
        this.owner.mesh.moveWithCollisions(this.currentMoveStep);
        const afterY = this.owner.mesh.position.y;

        if (this.verticalVelocity < 0 && Math.abs(afterY - beforeY) < 0.001) {
            this.verticalVelocity = -0.01;
        }
    }

    private startRoll(player: Player, now: number): void {
        this.currentState = AIState.ROLL;
        this.lastRollTime = now;
        this.owner.isRolling = true;

        console.log(`💨 ${this.owner.npcName} робить ПЕРЕКАТ!`);

        const mat = this.owner.mesh.material as StandardMaterial;
        if (mat) mat.diffuseColor = new Color3(1, 0.5, 0);

        const dirToPlayer = player.mesh.position.subtract(this.owner.mesh.position).normalize();
        const sideDir = Vector3.Cross(Vector3.Up(), dirToPlayer).normalize();
        const rollDirSign = Math.random() > 0.5 ? 1 : -1;
        this.rollDirection = sideDir.scale(rollDirSign);
    }

    private isSafeToStrafe(player: Player): boolean {
        const heightDiff = Math.abs(player.mesh.position.y - this.owner.mesh.position.y);
        if (heightDiff > 0.5) return false;

        const origin = this.owner.mesh.position.clone();
        origin.y += 0.5;
        const ray = new Ray(origin, Vector3.Down(), 1.5);
        const scene = this.owner.mesh.getScene();

        const hit = scene.pickWithRay(ray, (m) => m.checkCollisions && m !== this.owner.mesh);

        if (hit && hit.hit) {
            const normal = hit.getNormal();
            if (normal && normal.y < 0.98) {
                return false;
            }
        }

        return true;
    }

    private performRoll(deltaTime: number, now: number): void {
        const rollDuration = 600;
        const elapsed = now - this.lastRollTime;
        const progress = elapsed / rollDuration;

        if (progress >= 1.0) {
            this.currentState = AIState.CHASE;
            this.owner.isRolling = false;
            this.owner.mesh.scaling.y = 1.0;
            this.owner.resetMaterialColor();
            return;
        }

        let currentSpeedMultiplier = progress < 0.7 ? 1.2 : 0.5;
        const step = this.rollDirection.scale(0.008 * currentSpeedMultiplier * deltaTime);
        this.currentMoveStep.addInPlace(step);

        let scaleY = 1.0 - Math.sin(progress * Math.PI) * 0.4;
        this.owner.mesh.scaling.y = scaleY;
    }

    private performStrafe(player: Player, deltaTime: number): void {
        const dirToPlayer = player.mesh.position.subtract(this.owner.mesh.position);
        dirToPlayer.y = 0;
        dirToPlayer.normalize();

        this.owner.mesh.rotation.y = Math.atan2(dirToPlayer.x, dirToPlayer.z);

        const rightDir = Vector3.Cross(Vector3.Up(), dirToPlayer).normalize();

        const step = rightDir.scale(this.strafeDirection * 0.004 * deltaTime);
        step.addInPlace(dirToPlayer.scale(0.001 * deltaTime));

        this.currentMoveStep.addInPlace(step);
    }

    private startDodge(now: number): void {
        this.currentState = AIState.DODGE;
        this.lastDodgeTime = now;
        this.stateTimer = now + 400;
        console.log(`💨 ${this.owner.npcName} робить відскок!`);
    }

    private performDodge(player: Player, deltaTime: number, now: number): void {
        if (now > this.stateTimer) {
            this.currentState = AIState.CHASE;
            return;
        }

        const dirFromPlayer = this.owner.mesh.position.subtract(player.mesh.position);
        dirFromPlayer.y = 0;
        dirFromPlayer.normalize();

        const step = dirFromPlayer.scale(0.015 * deltaTime);
        this.currentMoveStep.addInPlace(step);
    }

    private moveTowards(targetPos: Vector3, deltaTime: number, speed: number): void {
        const now = performance.now();

        if (now - this.lastPathCalcTime > 300) {
            this.lastPathCalcTime = now;
            const path = this.owner.navPlugin.computePath(this.owner.mesh.position, targetPos);
            if (path) this.currentPath = path;
        }

        if (this.currentPath && this.currentPath.length > 1) {
            let nextWaypoint = this.currentPath[1];

            if (Vector3.Distance(this.owner.mesh.position, nextWaypoint) < 0.5 && this.currentPath.length > 2) {
                nextWaypoint = this.currentPath[2];
            }

            const direction = nextWaypoint.subtract(this.owner.mesh.position);
            direction.y = 0;

            if (direction.length() > 0.1) {
                direction.normalize();
                this.owner.mesh.rotation.y = Math.atan2(direction.x, direction.z);

                const step = direction.scale(speed * deltaTime);
                this.currentMoveStep.addInPlace(step);
            }
        } else {
            const dir = targetPos.subtract(this.owner.mesh.position);
            this.owner.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        }
    }

    private tryAttack(player: Player): void {
        const now = performance.now();
        const weaponStats = this.owner.weapon.stats;

        if (now - this.lastAttackTime > weaponStats.attackSpeed) {
            this.lastAttackTime = now;

            const pushDir = player.mesh.position.subtract(this.owner.mesh.position).normalize();

            player.takeDamage(new EnemyDamage(
                weaponStats.damage,
                this.owner,
                pushDir
            ));
            this.animateWeaponAttack();
        }
    }

    private animateWeaponAttack(): void {
        this.isAttackingVisual = true;
        this.attackStartTime = performance.now();
    }

    private handleWeaponAnimation(deltaTime: number): void {
        if (!this.isAttackingVisual) return;

        const weapon = this.owner.weapon;
        const duration = weapon.stats.attackSpeed;
        const elapsed = performance.now() - this.attackStartTime;
        const thrustDistance = weapon.stats.range * 0.7;

        if (elapsed < duration / 2) {
            weapon.mesh.position.z = 0.5 + (elapsed / (duration / 2)) * thrustDistance;

            const forward = this.owner.mesh.getDirection(Vector3.Forward()).normalize();
            this.currentMoveStep.addInPlace(forward.scale(0.008 * deltaTime));
        } else if (elapsed < duration) {
            weapon.mesh.position.z = (0.5 + thrustDistance) - ((elapsed - duration / 2) / (duration / 2)) * thrustDistance;
        } else {
            weapon.mesh.position.z = 0.5;
            this.isAttackingVisual = false;
        }
    }
}