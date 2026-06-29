import { Vector3 } from "@babylonjs/core";
import { EnemyBrain, AIState } from "./EnemyBrain";
import { Player } from "../../player/Player";
import { EnemyDamage } from "../../player/Damage/EnemyDamage";
import { VisionSensor } from "./VisionSensor"; // Підключаємо сенсор

export class SimpleMeleeBrain extends EnemyBrain {
    // Впроваджуємо модуль зору
    private vision: VisionSensor;

    private isAttackingVisual = false;
    private attackStartTime = 0;
    private lastAttackTime = 0;

    constructor(owner: any) {
        super(owner);
        // Налаштовуємо зір: радіус 15м, слух 2м, кут огляду 120° (0.5)
        this.vision = new VisionSensor(this.owner, 15, 2.0, 0.5);
    }

    public update(player: Player, deltaTime: number): void {
        if (this.owner.currentHp <= 0) {
            this.currentState = AIState.DEAD;
            return;
        }

        this.handleWeaponAnimation();

        const dist = Vector3.Distance(this.owner.mesh.position, player.mesh.position);
        const weaponRange = this.owner.weapon.stats.range;

        // ВИКОРИСТОВУЄМО МОДУЛЬ ЗОРУ
        const canDetectPlayer = this.vision.canDetect(player);

        switch (this.currentState) {
            case AIState.IDLE:
                if (canDetectPlayer) {
                    this.currentState = AIState.CHASE;
                    console.log(`👀 ${this.owner.npcName} помітив тебе!`);
                }
                break;

            case AIState.CHASE:
                // Втрата цілі, якщо гравець втік за радіус виявлення + запас
                if (dist > this.vision.detectionRange + 10) {
                    this.currentState = AIState.IDLE;
                    return;
                }

                if (dist <= weaponRange) {
                    this.currentState = AIState.ATTACK;
                } else {
                    this.moveTowards(player.mesh.position, deltaTime);
                }
                break;

            case AIState.ATTACK:
                if (dist > weaponRange) {
                    this.currentState = AIState.CHASE;
                } else {
                    this.tryAttack(player);
                }
                break;
        }
    }

    private moveTowards(targetPos: Vector3, deltaTime: number): void {
        const direction = targetPos.subtract(this.owner.mesh.position);
        direction.y = 0;
        direction.normalize();

        const targetRotation = Math.atan2(direction.x, direction.z);
        this.owner.mesh.rotation.y = targetRotation;

        const moveStep = direction.scale(0.005 * deltaTime);
        this.owner.mesh.moveWithCollisions(moveStep);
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

    private handleWeaponAnimation(): void {
        if (!this.isAttackingVisual) return;

        const weapon = this.owner.weapon;
        const duration = weapon.stats.attackSpeed;
        const elapsed = performance.now() - this.attackStartTime;
        const thrustDistance = weapon.stats.range * 0.7;

        if (elapsed < duration / 2) {
            weapon.mesh.position.z = 0.5 + (elapsed / (duration / 2)) * thrustDistance;
        } else if (elapsed < duration) {
            weapon.mesh.position.z = (0.5 + thrustDistance) - ((elapsed - duration / 2) / (duration / 2)) * thrustDistance;
        } else {
            weapon.mesh.position.z = 0.5;
            this.isAttackingVisual = false;
        }
    }
}