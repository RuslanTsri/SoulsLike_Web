// Замість enum використовуємо константу + as const
export const WeaponType = {
    SWORD: "Меч",
    AXE: "Сокира",
    SPEAR: "Спис",
    DAGGER: "Кинджал"
} as const;

// Експортуємо тип на основі цієї константи
export type WeaponType = typeof WeaponType[keyof typeof WeaponType];

export interface IWeaponStats {
    name: string;
    type: WeaponType;
    damage: number;
    staminaCost: number;
    attackSpeed: number; // Час анімації удару в мілісекундах
    range: number;       // Довжина зброї (і її хітбокса)
}