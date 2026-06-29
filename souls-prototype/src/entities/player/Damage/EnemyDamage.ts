import { Enemy } from "../../npc/Enemy";
import { Damage, DamageType } from "./Damage";
import { Vector3 } from "@babylonjs/core";

export class EnemyDamage extends Damage {
    // Явно оголошуємо властивість
    public attacker: Enemy;

    constructor(amount: number, attacker: Enemy, direction: Vector3) {
        // Викликаємо супер-конструктор батька
        super(amount, DamageType.PHYSICAL, direction, 0.2);
        // Присвоюємо значення
        this.attacker = attacker;
    }
}