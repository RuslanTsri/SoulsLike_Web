import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Warrior extends CharacterStats {
    constructor(name: string) {
        super(name, CharacterClass.Warrior, {
            str: 11, // Базова 1 + 10 бонусу
            hp: 11,  // Базова 1 + 10 бонусу
            agi: 6,  // Базова 1 + 5 бонусу
            end: 1,
            spr: 1,
            res: 1,
            fai: 1
        });
    }
}