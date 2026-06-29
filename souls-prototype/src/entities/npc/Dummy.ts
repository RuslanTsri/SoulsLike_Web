import { Scene, Vector3, MeshBuilder, StandardMaterial, Color3, RecastJSPlugin } from "@babylonjs/core";
import { Enemy } from "./Enemy";
import { UIManager } from "../../core/UIManager";
import { WeaponType } from "../items/WeaponData";
import { Weapon } from "../items/Weapon";
import { SoulsMeleeBrain } from "./AI/SoulsMeleeBrain";

export class Dummy extends Enemy {
    public maxHp = 100;
    public expReward = 50;

    constructor(scene: Scene, position: Vector3, uiManager: UIManager, navPlugin: RecastJSPlugin) {
        super(scene, uiManager, "Манекен-убивця", navPlugin);

        this.setupMesh(position);
        this.initUI();

        this.brain = new SoulsMeleeBrain(this, true); // canRoll = true
    }

    private setupMesh(position: Vector3) {
        this.mesh = MeshBuilder.CreateBox("dummy", { height: 2, width: 1, depth: 1 }, this.scene);
        this.mesh.position = position;
        this.mesh.checkCollisions = true;
        this.mesh.metadata = { enemyLogic: this };

        this.material = new StandardMaterial("dummyMat", this.scene);
        this.material.diffuseColor = new Color3(0.7, 0.2, 0.2);
        this.mesh.material = this.material;

        this.weapon = new Weapon(this.scene, this.mesh, {
            name: "Кийок манекена",
            type: WeaponType.SWORD,
            damage: 5,
            staminaCost: 0,
            attackSpeed: 1000,
            range: 2.5
        });

        this.weapon.mesh.position = new Vector3(0.6, 0, 0.5);
    }

    public resetMaterialColor(): void {
        if (this.material) {
            this.material.diffuseColor = new Color3(0.7, 0.2, 0.2);
        }
    }
}