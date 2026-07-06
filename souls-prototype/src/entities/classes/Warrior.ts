import { CharacterStats, CharacterClass } from "../base/CharacterStats";

export class Warrior extends CharacterStats {
    constructor(name: string) {
        super(
            name,
            CharacterClass.Warrior,
            "Mannequin", // 3-й аргумент: ШЛЯХ
            { str: 11, agi: 6, hp: 11, end: 1, spr: 1, res: 1, fai: 1 } // 4-й аргумент: СТАТИ
        );
    }
}