// src/entities/items/Weapon.ts
import { Mesh, MeshBuilder, Scene, Vector3, StandardMaterial, Color3 } from "@babylonjs/core";
import { type IWeaponStats } from "./WeaponData";
import { AssetManager } from "../../core/AssetManager";

export class Weapon {
    public mesh: Mesh;
    public stats: IWeaponStats;
    private scene: Scene;
    public tipDebug: Mesh | null = null;

    constructor(scene: Scene, parentMesh: Mesh, stats: IWeaponStats) {
        this.scene = scene;
        this.stats = stats;

        const weaponData = AssetManager.instantiateModel("RustySword");

        if (weaponData) {
            this.mesh = weaponData.rootMesh;
            this.mesh.scaling = new Vector3(1, 1, 1);
            this.mesh.computeWorldMatrix(true);

            // Вираховуємо реальний розмір моделі
            const boundingInfo = this.mesh.getHierarchyBoundingVectors(true);
            const size = boundingInfo.max.subtract(boundingInfo.min);

            // Знаходимо НАЙБІЛЬШЕ значення з трьох осей
            this.stats.range = Math.max(size.x, size.y, size.z);
            console.log(`📏 Довжина зброї [${this.stats.name}] синхронізована: ${this.stats.range.toFixed(2)}`);

            this.mesh.parent = parentMesh;
            this.createDebugHitbox(size); // Передаємо розміри в метод створення кульки
        } else {
            console.error("❌ Не вдалося завантажити модель меча, створюю пустишку!");
            this.mesh = new Mesh("emptyWeapon", this.scene);
            this.mesh.parent = parentMesh;
        }
    }

    private createDebugHitbox(size: Vector3) {
        this.tipDebug = MeshBuilder.CreateSphere("swordTip", { diameter: 0.1 }, this.scene);

        const debugMat = new StandardMaterial("debugMat", this.scene);
        debugMat.diffuseColor = new Color3(1, 0, 0);
        debugMat.emissiveColor = new Color3(1, 0, 0);
        debugMat.alpha = 0.5;
        this.tipDebug.material = debugMat;

        this.tipDebug.parent = this.mesh;
        this.tipDebug.isPickable = false;
        this.tipDebug.checkCollisions = false;

        // РОЗУМНЕ РОЗТАШУВАННЯ: ставимо кульку на ту вісь, яка є найдовшою
        if (this.stats.range === size.x) {
            this.tipDebug.position.x = this.stats.range;
        } else if (this.stats.range === size.y) {
            this.tipDebug.position.y = this.stats.range;
        } else {
            this.tipDebug.position.z = this.stats.range;
        }
        this.tipDebug.isVisible = false; // Вимикає відображення маркера
    }
}