// src/core/SaveManager.ts
// Проста система збереження персонажів у localStorage браузера.
import { CharacterStats, CharacterClass } from "../entities/base/CharacterStats";
import { Warrior } from "../entities/classes/Warrior";
import { Rogue } from "../entities/classes/Rogue";
import { Mage } from "../entities/classes/Mage";

const STORAGE_KEY = "voidborn_characters_v1";

interface SavedCharacter {
    name: string;
    charClass: CharacterClass;
    level: number;
    currentExp: number;
    maxExp: number;
    gearLevel: number;
    currentHp: number;
    currentMp: number;
    currentStamina: number;
    strength: number;
    agility: number;
    health: number;
    endurance: number;
    spirit: number;
    resistance: number;
    faith: number;
}

export class SaveManager {
    /** Зберігає весь список персонажів гравця. */
    public static saveCharacters(characters: CharacterStats[]): void {
        try {
            const data: SavedCharacter[] = characters.map((c) => ({
                name: c.name,
                charClass: c.charClass,
                level: c.level,
                currentExp: c.currentExp,
                maxExp: c.maxExp,
                gearLevel: c.gearLevel,
                currentHp: c.currentHp,
                currentMp: c.currentMp,
                currentStamina: c.currentStamina,
                strength: c.strength,
                agility: c.agility,
                health: c.health,
                endurance: c.endurance,
                spirit: c.spirit,
                resistance: c.resistance,
                faith: c.faith,
            }));
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            console.error("❌ Не вдалося зберегти персонажів:", e);
        }
    }

    /** Завантажує список персонажів. Повертає порожній масив, якщо збережень немає. */
    public static loadCharacters(): CharacterStats[] {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];

            const data: SavedCharacter[] = JSON.parse(raw);

            return data.map((saved) => {
                const char = SaveManager.createByClass(saved.charClass, saved.name);

                char.level = saved.level;
                char.currentExp = saved.currentExp;
                char.maxExp = saved.maxExp;
                char.gearLevel = saved.gearLevel;

                // Атрибути виставляємо ДО поточних ХП/МП/Витривалості,
                // бо максимальні значення розраховуються саме з атрибутів.
                char.strength = saved.strength;
                char.agility = saved.agility;
                char.health = saved.health;
                char.endurance = saved.endurance;
                char.spirit = saved.spirit;
                char.resistance = saved.resistance;
                char.faith = saved.faith;

                char.currentHp = Math.min(saved.currentHp, char.maxHp);
                char.currentMp = Math.min(saved.currentMp, char.maxMp);
                char.currentStamina = Math.min(saved.currentStamina, char.maxStamina);

                return char;
            });
        } catch (e) {
            console.error("❌ Не вдалося завантажити збережених персонажів:", e);
            return [];
        }
    }

    private static createByClass(charClass: CharacterClass, name: string): CharacterStats {
        switch (charClass) {
            case CharacterClass.Rogue:
                return new Rogue(name);
            case CharacterClass.Mage:
                return new Mage(name);
            case CharacterClass.Warrior:
            default:
                return new Warrior(name);
        }
    }
}
