import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Rogue extends CharacterStats {
    constructor(name: string) {
        super(name, CharacterClass.Rogue, {
            str: 1,
            hp: 1,
            agi: 11, // Базова 1 + 10
            end: 11, // Базова 1 + 10
            spr: 1,
            res: 11, // Базова 1 + 10
            fai: 1
        });
    }
}