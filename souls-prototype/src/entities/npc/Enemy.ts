import { Mesh, Scene, StandardMaterial, Color3, RecastJSPlugin } from "@babylonjs/core";
import { UIManager } from "../../core/UIManager";
import { EnemyBrain } from "./AI/EnemyBrain";
import { Player } from "../player/Player";
import { Weapon } from "../items/Weapon";
import {EventManager} from "../../core/EventManager.ts";

export abstract class Enemy {
    public mesh!: Mesh;
    protected material!: StandardMaterial;
    public isRolling: boolean = false;
    public weapon!: Weapon;

    protected scene: Scene;
    protected uiManager: UIManager;
    public npcName: string;

    public abstract maxHp: number;
    public currentHp!: number;
    public abstract expReward: number;
    public isDead: boolean = false;
    public isTargeted: boolean = false;
    public navPlugin: RecastJSPlugin;

    public brain: EnemyBrain | null = null;

    protected enemyUI!: {
        updateHP: (c: number, m: number, t?: boolean) => void,
        showDamage: (d: number) => void,
        dispose: () => void
    };

    constructor(scene: Scene, uiManager: UIManager, npcName: string, navPlugin: RecastJSPlugin) {
        this.scene = scene;
        this.uiManager = uiManager;
        this.npcName = npcName;
        this.navPlugin = navPlugin; // ЗБЕРІГАЄМО
    }

    public update(player: Player, deltaTime: number): void {
        if (this.isDead || this.currentHp <= 0) return;

        if (this.brain) {
            this.brain.update(player, deltaTime);
        }
    }

    protected initUI(): void {
        this.currentHp = this.maxHp;
        this.enemyUI = this.uiManager.createEnemyUI(this.mesh, this.npcName, this.scene);
    }

    public setTargeted(state: boolean): void {
        this.isTargeted = state;
        this.enemyUI.updateHP(this.currentHp, this.maxHp, this.isTargeted);
    }

    public takeDamage(damage: number, weaponName: string): void {
        // Якщо вже мертвий - ігноруємо удари
        if (this.currentHp <= 0 || this.isDead) return;

        if (this.isRolling) {
            console.log(`🛡️ [${this.npcName}] ухилився перекатом!`);
            return;
        }

        console.log(`[${this.npcName}] отримав урон від ${weaponName}`);

        this.currentHp -= damage;
        if (this.currentHp < 0) this.currentHp = 0; // Не даємо ХП піти в мінус

        this.enemyUI.updateHP(this.currentHp, this.maxHp, this.isTargeted);
        this.enemyUI.showDamage(damage);

        this.material.diffuseColor = new Color3(1, 1, 1); // Спалах від удару

        // ПЕРЕВІРКА НА СМЕРТЬ
        if (this.currentHp === 0) {
            this.isDead = true; // Миттєво ставимо статус, щоб не вбили двічі

            // 👇 ВИКИДАЄМО ІВЕНТ З НАГОРОДОЮ!
            EventManager.emit("enemy_killed", this.expReward);
            console.log(`💀 [${this.npcName}] знищений! Випадає ${this.expReward} EXP`);

            setTimeout(() => {
                this.material.diffuseColor = new Color3(0.3, 0.3, 0.3); // Труп стає сірим
                this.enemyUI.updateHP(0, this.maxHp, false);
                this.mesh.checkCollisions = false;
            }, 150);
        } else {
            // Якщо вижив - просто повертаємо колір
            setTimeout(() => {
                if (!this.isDead) this.resetMaterialColor();
            }, 150);
        }
    }

    // ЄДИНИЙ правильний запис для абстрактного методу:
    public abstract resetMaterialColor(): void;
}