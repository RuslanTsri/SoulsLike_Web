import { Enemy } from "../Enemy";
import { Player } from "../../player/Player";

export const AIState = {
    IDLE: "IDLE",
    CHASE: "CHASE",
    STRAFE: "STRAFE", // Кружляє навколо
    DODGE: "DODGE",   // Різкий відскок назад
    ATTACK: "ATTACK",
    ROLL: "ROLL",
    DEAD: "DEAD"
} as const;

export type AIState = (typeof AIState)[keyof typeof AIState];

export abstract class EnemyBrain {
    public owner: Enemy;
    public currentState: AIState = AIState.IDLE;

    constructor(owner: Enemy) {
        this.owner = owner;
    }

    public abstract update(player: Player, deltaTime: number): void;
}