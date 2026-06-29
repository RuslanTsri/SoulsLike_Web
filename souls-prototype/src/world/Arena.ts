import { Scene, MeshBuilder, StandardMaterial, Color3, Vector3, DynamicTexture, Mesh } from "@babylonjs/core";

export class Arena {
    public readonly size = 100;
    private scene: Scene;

    constructor(scene: Scene) {
        this.scene = scene;
        this.scene.collisionsEnabled = true;
        this.scene.gravity = new Vector3(0, -0.15, 0);

        this.buildGround();
        this.buildEnvironment();
    }

    private buildGround(): void {
        const ground = MeshBuilder.CreateGround("ground", { width: this.size, height: this.size }, this.scene);
        const groundMat = new StandardMaterial("groundMat", this.scene);

        const texture = new DynamicTexture("checkerboard", { width: 1024, height: 1024 }, this.scene, false);
        const ctx = texture.getContext();
        ctx.fillStyle = "#1a1a1a"; ctx.fillRect(0, 0, 1024, 1024);
        ctx.fillStyle = "#252525";
        ctx.fillRect(0, 0, 512, 512); ctx.fillRect(512, 512, 512, 512);

        texture.update();
        texture.uScale = this.size / 10;
        texture.vScale = this.size / 10;

        groundMat.diffuseTexture = texture;
        groundMat.specularColor = new Color3(0, 0, 0);
        ground.material = groundMat;
        ground.checkCollisions = true;
    }

    private createBlock(name: string, w: number, h: number, d: number, x: number, y: number, z: number, color = new Color3(0.3, 0.3, 0.3)): Mesh {
        const block = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, this.scene);
        block.position = new Vector3(x, y, z);
        const mat = new StandardMaterial(`${name}Mat`, this.scene);
        mat.diffuseColor = color;
        block.material = mat;
        block.checkCollisions = true;
        return block;
    }

    private buildEnvironment(): void {
        // --- 1. ЦЕНТР (Spawn Point) ---
        // Залишаємо чистим радіус 10 метрів навколо (0,0,0)
        this.createBlock("CenterMark", 2, 0.05, 2, 0, 0.02, 0, new Color3(0.2, 0.8, 0.2));
// Створюємо небезпечну зону
        this.createBlock("LavaZone", 10, 0.5, 10, 15, 0.2, 15, new Color3(1, 0.2, 0));
        // --- 2. ВЕЖА ПРИБУЛЬЦІВ (Північно-Західний кут) ---
        const tx = -35, tz = 35;
        this.createBlock("Tower_Floor1", 15, 0.5, 15, tx, 5, tz, new Color3(0.2, 0.2, 0.4));
        this.createBlock("Tower_Floor2", 12, 0.5, 12, tx, 10, tz, new Color3(0.2, 0.2, 0.5));
        this.createBlock("Tower_Pillar", 2, 15, 2, tx, 7.5, tz);

        // Пандуси замість сходинок (зручно для фізики)
        const ramp1 = this.createBlock("Ramp_1", 4, 0.5, 15.5, tx + 8, 2, tz - 8 );
        ramp1.rotation.x = -Math.PI / 8; // Нахил

        const ramp2 = this.createBlock("Ramp_2", 4, 0.5, 13, tx, 7.3, tz - 8);
        ramp2.rotation.x = -Math.PI / 8;
        ramp2.rotation.y = -Math.PI / 2;

        // --- 3. ТРЕНУВАЛЬНА ЗОНА (Північно-Східний кут) ---
        // Тут в Game.ts ми заспавнимо манекенів
        const azX = 35, azZ = 35;
        this.createBlock("Arena_Base", 20, 0.2, 20, azX, 0.1, azZ, new Color3(0.4, 0.1, 0.1));
        // Декоративні стовпи для логіки "ховайся та бий"
        for (let i = 0; i < 4; i++) {
            const angle = (i * Math.PI) / 2;
            this.createBlock(`ArenaPillar_${i}`, 1.5, 6, 1.5, azX + Math.cos(angle)*7, 3, azZ + Math.sin(angle)*7);
        }

        // --- 4. ЛАБІРИНТ ТА ТУНЕЛІ (Південна частина) ---
        // Стіни лабіринту
        const mazeY = 2.5;
        this.createBlock("Maze_Wall1", 30, 5, 1, 15, mazeY, -20);
        this.createBlock("Maze_Wall2", 1, 5, 20, 30, mazeY, -30);
        this.createBlock("Maze_Wall3", 20, 5, 1, 10, mazeY, -40);

        // Тунель (Південно-Східний кут)
        const tunX = 35, tunZ = -35;
        this.createBlock("Tun_L", 1, 4, 15, tunX - 3, 2, tunZ);
        this.createBlock("Tun_R", 1, 4, 15, tunX + 3, 2, tunZ);
        this.createBlock("Tun_Roof", 7, 0.5, 15, tunX, 4, tunZ, new Color3(0.1, 0.1, 0.1));

        // --- 5. ПАРКУР-ЗОНА (Південно-Західний кут) ---
        // Для тестів перекатів на висоті
        for (let i = 0; i < 5; i++) {
            this.createBlock(`P_Platform_${i}`, 5, 0.5, 5, -35 + (i * 2), 1 + i, -15 - (i * 6), new Color3(0.5, 0.4, 0.2));
        }

        // --- ЗОВНІШНІ ГРАНИЦІ ---
        const wallH = 15;
        const bCol = new Color3(0.05, 0.05, 0.05);
        this.createBlock("B_N", this.size, wallH, 1, 0, wallH/2, this.size/2, bCol);
        this.createBlock("B_S", this.size, wallH, 1, 0, wallH/2, -this.size/2, bCol);
        this.createBlock("B_E", 1, wallH, this.size, this.size/2, wallH/2, 0, bCol);
        this.createBlock("B_W", 1, wallH, this.size, -this.size/2, wallH/2, 0, bCol);
    }
}