import { Vector3, Ray } from "@babylonjs/core";
import { Enemy } from "../Enemy";
import { Player } from "../../player/Player";

export class VisionSensor {
    private owner: Enemy;
    public detectionRange: number;
    public touchRange: number;
    public fovThreshold: number;

    constructor(
        owner: Enemy,
        detectionRange: number = 15,
        touchRange: number = 2.0,
        fovThreshold: number = 0.5
    ) {
        this.owner = owner;
        this.detectionRange = detectionRange;
        this.touchRange = touchRange;
        this.fovThreshold = fovThreshold;
    }

    public canDetect(player: Player): boolean {
        const dist = Vector3.Distance(this.owner.mesh.position, player.mesh.position);

        if (dist <= this.touchRange) return true;
        if (dist > this.detectionRange) return false;

        const forward = this.owner.mesh.getDirection(Vector3.Forward()).normalize();
        const dirToPlayer = player.mesh.position.subtract(this.owner.mesh.position).normalize();
        const dot = Vector3.Dot(forward, dirToPlayer);

        if (dot > this.fovThreshold) {
            return this.hasLineOfSight(player);
        }

        return false;
    }

    private hasLineOfSight(player: Player): boolean {
        const startPos = this.owner.mesh.position.clone();
        startPos.y += 1;

        const dir = player.mesh.position.subtract(startPos).normalize();
        const ray = new Ray(startPos, dir, this.detectionRange);

        // ВИПРАВЛЕНО: Звертаємось до сцени через публічний mesh
        const scene = this.owner.mesh.getScene();
        const hit = scene.pickWithRay(ray, (m) =>
            m.checkCollisions &&
            m !== this.owner.mesh &&
            !m.name.includes("visual")
        );

        return hit !== null && hit.pickedMesh !== null && hit.pickedMesh.name === "player_physics";
    }
}