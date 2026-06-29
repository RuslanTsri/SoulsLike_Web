import { Vector3 } from "@babylonjs/core";

// Замість enum використовуємо константний об'єкт
export const DamageType = {
    PHYSICAL: "PHYSICAL",
    FALL: "FALL",
    MAGIC: "MAGIC",
    POISON: "POISON"
} as const;

// Створюємо тип із значень об'єкта
export type DamageType = (typeof DamageType)[keyof typeof DamageType];

export class Damage {
    // Явно оголошуємо властивості
    public amount: number;
    public type: DamageType;
    public direction: Vector3;
    public knockbackForce: number;

    constructor(
        amount: number,
        type: DamageType = DamageType.PHYSICAL,
        direction: Vector3 = Vector3.Zero(),
        knockbackForce: number = 0
    ) {
        // Явно присвоюємо значення (без public у конструкторі)
        this.amount = amount;
        this.type = type;
        this.direction = direction;
        this.knockbackForce = knockbackForce;
    }
}