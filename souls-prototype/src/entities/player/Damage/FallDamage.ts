import { Damage, DamageType } from "./Damage";

export class FallDamage extends Damage {
    constructor(amount: number) {
        super(amount, DamageType.FALL);
    }
}