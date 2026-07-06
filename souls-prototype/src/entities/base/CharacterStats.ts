// ДОДАЄМО ІМПОРТ НА ПОЧАТКУ ФАЙЛУ
import { EventManager } from "../../core/EventManager";

// Звичайний JS-об'єкт, який не можна змінювати (завдяки as const)
export const CharacterClass = {
    Warrior: "Warrior",
    Rogue: "Rogue",
    Mage: "Mage"
} as const;

export type CharacterClass = typeof CharacterClass[keyof typeof CharacterClass];

export class CharacterStats {
    // ==========================================
    // 1. ОСНОВНЕ
    // ==========================================
    public name: string;
    public charClass: CharacterClass;
    public modelUrl: string;
    public level: number = 1;


    public currentExp: number = 0;
    public maxExp: number = 100;

    public expMultiplier: number = 1.0;
    public gearLevel: number = 1;

    public currentHp: number;
    public currentMp: number;
    public currentStamina: number;

    // ==========================================
    // 3. ХАРАКТЕРИСТИКИ
    // ==========================================
    private _strength: number;
    private _agility: number;
    private _health: number;
    private _endurance: number;
    private _spirit: number;
    private _resistance: number;
    private _faith: number;

    constructor(
        name: string,
        charClass: CharacterClass,
        modelUrl: string,
        // ВИДАЛЕНО modelUrl: string звідси, залишені тільки цифри
        baseStats: { str: number, agi: number, hp: number, end: number, spr: number, res: number, fai: number }
    ) {
        this.name = name;
        this.charClass = charClass;

        this._strength = baseStats.str;
        this._agility = baseStats.agi;
        this._health = baseStats.hp;
        this._endurance = baseStats.end;
        this._spirit = baseStats.spr;
        this._resistance = baseStats.res;
        this._faith = baseStats.fai;

        this.currentHp = 100 + (this._health * 15);
        this.currentMp = 50 + (this._spirit * 10);
        this.currentStamina = 80 + (this._endurance * 5);
        this.modelUrl = modelUrl;
    }

    // --- Геттери та сеттери атрибутів ---
    set strength(val: number) { this._strength = Math.min(100, Math.max(1, val)); }
    get strength(): number { return this._strength; }

    set agility(val: number) { this._agility = Math.min(100, Math.max(1, val)); }
    get agility(): number { return this._agility; }

    set health(val: number) { this._health = Math.min(100, Math.max(1, val)); }
    get health(): number { return this._health; }

    set endurance(val: number) { this._endurance = Math.min(100, Math.max(1, val)); }
    get endurance(): number { return this._endurance; }

    set spirit(val: number) { this._spirit = Math.min(100, Math.max(1, val)); }
    get spirit(): number { return this._spirit; }

    set resistance(val: number) { this._resistance = Math.min(100, Math.max(1, val)); }
    get resistance(): number { return this._resistance; }

    set faith(val: number) { this._faith = Math.min(100, Math.max(1, val)); }
    get faith(): number { return this._faith; }

    // --- Розрахункові показники ---
    get maxHp(): number { return 100 + (this.health * 15); }
    get maxMp(): number { return 50 + (this.spirit * 10); }
    get maxStamina(): number { return 80 + (this.endurance * 5); }

    get physAttack(): number { return (this.strength * 2) + (this.gearLevel * 10); }
    get magAttack(): number { return (this.spirit * 2) + (this.gearLevel * 10); }

    get physDefense(): number { return (this.resistance * 1.5) + (this.strength * 0.5) + (this.gearLevel * 5); }
    get magDefense(): number { return (this.resistance * 1.5) + (this.spirit * 0.5) + (this.gearLevel * 5); }

    get physCritChance(): number { return 5 + (this.agility * 0.2); }
    get magCritChance(): number { return 5 + (this.faith * 0.2); }

    get physCritDamage(): number { return 150 + (this.strength * 0.8); }
    get magCritDamage(): number { return 150 + (this.spirit * 0.8); }

    // --- ЛОГІКА ДОСВІДУ ТА LEVEL UP ---
    public addExp(amount: number) {
        const finalExp = amount * this.expMultiplier;
        this.currentExp += finalExp;

        // Перевірка на підвищення рівня
        while (this.currentExp >= this.maxExp) {
            this.currentExp -= this.maxExp;
            this.level++;

            // Збільшуємо складність наступного рівня
            this.maxExp = Math.floor(this.maxExp * 1.2);

            console.log(`✨ LEVEL UP! Тепер твій рівень: ${this.level}`);

            // Відновлення ХП/МП при левел-апі
            this.currentHp = this.maxHp;
            this.currentMp = this.maxMp;

            // ==========================================
            // НОВЕ: ЕМІТИМО ПОДІЮ LEVEL UP ТУТ
            // ==========================================
            EventManager.emit("level_up", this.level);
        }

        console.log(`Отримано ${finalExp} досвіду! Поточний прогрес: ${this.currentExp}/${this.maxExp}`);
    }
}