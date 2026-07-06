import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Rogue extends CharacterStats {
    constructor(name: string) {
        super(
            name,
            CharacterClass.Warrior,
            "Mannequin", // 3-й аргумент: ШЛЯХ
            { str: 1, agi: 11, hp: 1, end: 11, spr: 1, res: 11, fai: 1 }
        );
    }
}