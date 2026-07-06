import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Mage extends CharacterStats {
    constructor(name: string) {
        super(
            name,
            CharacterClass.Warrior,
            "Mannequin",
            { str: 6, agi: 1, hp: 1, end: 1, spr: 16, res: 1, fai: 16 }
        );
    }
}