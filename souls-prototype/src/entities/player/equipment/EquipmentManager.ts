import { Mesh } from "@babylonjs/core";
import { Weapon } from "../../items/Weapon";
import { WeaponEquipper, GripType } from "./WeaponEquipper";
import { PlayerAnimator } from "../Animation/PlayerAnimator";

export class EquipmentManager {
    public currentMainHand: Weapon | null = null;
    public currentOffHand: Weapon | null = null; // Для щита або другої зброї

    private modelRoot: Mesh;
    private animator: PlayerAnimator;

    constructor(modelRoot: Mesh, animator: PlayerAnimator) {
        this.modelRoot = modelRoot;
        this.animator = animator;
    }

    /**
     * Одягає зброю, налаштовує візуал і готує анімації
     */
    public equipMainWeapon(weapon: Weapon, gripType: GripType = GripType.ONE_HANDED_RIGHT) {
        // Якщо вже щось є в руках — можна тут написати логіку зняття (unequip)

        this.currentMainHand = weapon;

        // 1. Прив'язуємо візуально через наш новий клас
        const success = WeaponEquipper.attachWeapon(weapon.mesh, this.modelRoot, gripType);

        if (success) {
            console.log(`🗡️ Екіпіровано: ${weapon.stats.name}`);

            // 2. Зміна стійки (Idle) залежно від зброї
            // Наприклад, якщо це лук, можна викликати animator.combat.playBowIdle()
            // Поки що залишаємо базовий Idle:
            this.animator.base.playIdle();
        }
    }

    /**
     * Повертає поточний урон. Зручно, коли зброї може не бути (б'є кулаками)
     */
    public getCurrentDamage(): number {
        return this.currentMainHand ? this.currentMainHand.stats.damage : 5; // 5 - урон з кулака
    }

    public getAttackSpeed(): number {
        return this.currentMainHand ? this.currentMainHand.stats.attackSpeed : 250;
    }
}