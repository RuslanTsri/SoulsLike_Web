import { Mesh, Vector3 } from "@babylonjs/core"; // Видалили невикористаний TransformNode

// ==========================================
// НОВИЙ ПІДХІД ЗАМІСТЬ ENUM (Вирішує TS1294)
// ==========================================
export const GripType = {
    ONE_HANDED_RIGHT: "ONE_HANDED_RIGHT",
    TWO_HANDED: "TWO_HANDED",
    SHIELD_LEFT: "SHIELD_LEFT",
    BOW_LEFT: "BOW_LEFT"
} as const;

// Експортуємо тип, щоб TypeScript продовжував жорстко перевіряти твої функції
export type GripType = typeof GripType[keyof typeof GripType];

export class WeaponEquipper {
    /**
     * Головний метод для фізичної прив'язки меша до кістки
     */
    public static attachWeapon(weaponMesh: Mesh, modelRoot: Mesh, gripType: GripType): boolean {
        // 1. Визначаємо, в якій руці має бути зброя
        let targetBoneName = "hand_r";
        if (gripType === GripType.SHIELD_LEFT || gripType === GripType.BOW_LEFT) {
            targetBoneName = "hand_l";
        }

        // 2. Шукаємо кістку
        const handNode = modelRoot.getChildTransformNodes(false, (node) =>
            node.name.includes(targetBoneName) || node.name.toLowerCase().includes(targetBoneName.toLowerCase())
        )[0];

        if (!handNode) {
            console.error(`❌ Кістку ${targetBoneName} не знайдено!`);
            return false;
        }

        // 3. Базова прив'язка
        weaponMesh.parent = handNode;
        weaponMesh.checkCollisions = false; // Вимикаємо, щоб зброя не штовхала самого гравця

        // 4. Застосовуємо зміщення (Офсети) залежно від типу хвату
        this.applyOffsets(weaponMesh, gripType);

        return true;
    }

    private static applyOffsets(mesh: Mesh, gripType: GripType) {
        // Скидаємо в нуль перед налаштуванням
        mesh.position = Vector3.Zero();
        mesh.rotation = Vector3.Zero();

        // ТУТ ТИ БУДЕШ ПІДБИРАТИ ІДЕАЛЬНІ КУТИ ДЛЯ СВОЇХ МОДЕЛЬОК
        switch (gripType) {
            case GripType.ONE_HANDED_RIGHT:
                // Посунь меч по осях так, щоб рука тримала за рукоятку
                mesh.position = new Vector3(-0.03, 0.08, 0);
                // Покрути, щоб лезо дивилося вперед
                mesh.rotation = new Vector3(-Math.PI, Math.PI, Math.PI / 2);
                break;
            case GripType.TWO_HANDED:
                mesh.position = new Vector3(0, 0.15, 0);
                mesh.rotation = new Vector3(Math.PI / 2 + 6, Math.PI / 4, 0);
                break;
            case GripType.SHIELD_LEFT:
                // Щит зазвичай висить не в самій долоні, а трохи на передпліччі
                mesh.position = new Vector3(-0.1, 0.05, 0);
                mesh.rotation = new Vector3(0, -Math.PI / 2, 0);
                break;
            case GripType.BOW_LEFT:
                mesh.position = new Vector3(0, 0.1, 0);
                mesh.rotation = new Vector3(0, 0, Math.PI / 2);
                break;
        }
    }
}