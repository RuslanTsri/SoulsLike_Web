import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Mage extends CharacterStats {
    constructor(name: string) {
        super(name, CharacterClass.Mage, {
            str: 6,  // Базова 1 + 5
            hp: 1,
            agi: 1,
            end: 1,
            spr: 16, // Базова 1 + 15
            res: 1,
            fai: 16  // Базова 1 + 15
        });
    }
}