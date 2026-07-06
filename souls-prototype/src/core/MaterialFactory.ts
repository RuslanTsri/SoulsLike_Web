// src/core/MaterialFactory.ts
import { Scene, Mesh, PBRMaterial, Texture, Color3 } from "@babylonjs/core";

export class MaterialFactory {
    public static applyConcreteTexture(mesh: Mesh, textureUrl: string, scene: Scene) {
        const pbr = new PBRMaterial(mesh.name + "_concrete", scene);

        // Створюємо текстуру окремою змінною, щоб її налаштувати
        const tex = new Texture(textureUrl, scene);

        // ==========================================
        // ФІКС РОЗТЯГУВАННЯ (ТАЙЛІНГ)
        // ==========================================
        tex.uScale = 4; // Повторюємо текстуру 4 рази по горизонталі (по колу)
        tex.vScale = 4; // Повторюємо 4 рази по вертикалі (і на кришці)

        // Основна текстура (колір)
        pbr.albedoTexture = tex;

        // Налаштування реалістичності для бетону
        pbr.roughness = 0.9;
        pbr.metallic = 0.05;

        // Щоб текстура не була занадто яскравою у тіні
        pbr.ambientColor = new Color3(0.2, 0.2, 0.2);

        mesh.material = pbr;
    }
}