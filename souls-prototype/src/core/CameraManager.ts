import {
    Scene, ArcRotateCamera, Vector3, Ray,
    TransformNode, Scalar, Engine, PointerEventTypes
} from "@babylonjs/core";
import { Player } from "../entities/player/Player";
import { Enemy } from "../entities/npc/Enemy";

export class CameraManager {
    public camera: ArcRotateCamera;
    private camRoot: TransformNode;

    private scene: Scene;
    private engine: Engine;
    private player: Player;

    private readonly DEFAULT_RADIUS = 6;
    private readonly MIN_RADIUS = 0.5;
    private readonly CAMERA_SPEED = 0.003;
    private readonly LERP_SPEED = 0.15;

    private currentTarget: Enemy | null = null;
    private targetRadius = this.DEFAULT_RADIUS;

    // Власні ідеальні кути (мишка та Lock-on керують ТІЛЬКИ ними)
    private idealAlpha: number = -Math.PI / 2;
    private idealBeta: number = Math.PI / 3;

    // ЗМІННІ ДЛЯ ДЕТЕКТОРА (КАПКАНІВ)
    private lastAlpha: number = 0;
    private lastBeta: number = 0;
    private lastCamPos: Vector3 = Vector3.Zero();

    constructor(scene: Scene, engine: Engine, player: Player) {
        this.scene = scene;
        this.engine = engine;
        this.player = player;

        // Якір камери (плавно слідує за гравцем)
        this.camRoot = new TransformNode("camRoot", scene);
        this.camRoot.position = player.mesh.position.add(new Vector3(0.5, 1.5, 0));

        this.camera = new ArcRotateCamera("mainCam", this.idealAlpha, this.idealBeta, this.DEFAULT_RADIUS, Vector3.Zero(), scene);
        this.camera.lockedTarget = this.camRoot;

        // Повністю відключаємо управління Babylon.js (керуємо самі)
        this.camera.inputs.clear();
        this.camera.checkCollisions = false;
        this.camera.inertia = 0;

        // СУПЕР-ФІКС GIMBAL LOCK:
        // Не даємо камері подивитися РІВНО вниз (90 градусів). Зупиняємо на 85 градусах.
        this.camera.upperBetaLimit = 1.45;
        this.camera.lowerBetaLimit = 0.1;

        this.setupPointerLock();
    }

    private setupPointerLock() {
        // Захоплення курсора при кліку
        this.scene.onPointerDown = () => {
            if (!this.engine.isPointerLock) this.engine.enterPointerlock();
        };

        // Читаємо рух миші
        this.scene.onPointerObservable.add((pi) => {
            if (this.engine.isPointerLock && pi.type === PointerEventTypes.POINTERMOVE && !this.currentTarget) {
                const evt = pi.event as MouseEvent;

                // ==========================================
                // 🚨 КАПКАН 1: Аномалія мишки (Сміття від Pointer Lock)
                // ==========================================
                if (Math.abs(evt.movementX) > 80 || Math.abs(evt.movementY) > 80) {
                    // console.warn(`🖱️ [БЛОКОВАНО СКАЧОК МИШКИ] dX: ${evt.movementX}, dY: ${evt.movementY}`);
                    return; // ІГНОРУЄМО ЦЕЙ КАДР!
                }

                // Горизонталь (Alpha)
                this.idealAlpha -= evt.movementX * this.CAMERA_SPEED;

                // Вертикаль (Beta) - захист від виходу за межі
                this.idealBeta -= evt.movementY * this.CAMERA_SPEED;
                this.idealBeta = Math.max(this.camera.lowerBetaLimit!, Math.min(this.camera.upperBetaLimit!, this.idealBeta));
            }
        });
    }

    public setLockTarget(target: Enemy | null) {
        this.currentTarget = target;

        // Синхронізація: якщо ми тільки що скинули ціль, мишка підхоплює поточний кут
        if (!target) {
            this.idealAlpha = this.camera.alpha;
            this.idealBeta = this.camera.beta;
        }
    }

    public update() {
        // --- 1. ПЛАВНЕ СЛІДУВАННЯ (Якір камери) ---
        // Беремо напрямок Right, бо він захищений від зламу на екстремальних кутах
        const right = this.camera.getDirection(Vector3.Right());
        right.y = 0;
        if (right.length() > 0) right.normalize();

        const idealCamPos = this.player.mesh.position.clone();
        idealCamPos.y += 1.5;
        idealCamPos.addInPlace(right.scale(0.5));

        this.camRoot.position = Vector3.Lerp(this.camRoot.position, idealCamPos, this.LERP_SPEED);


        // --- 2. ЛОГІКА КУТІВ (Захват цілі vs Мишка) ---
        if (this.currentTarget) {
            if (this.currentTarget.currentHp > 0) {
                // Вираховуємо кут до ворога
                const dir = this.currentTarget.mesh.position.subtract(this.player.mesh.position);
                const targetAlpha = Math.atan2(-dir.z, -dir.x);

                // Знаходимо найкоротший шлях повороту
                let diff = targetAlpha - this.idealAlpha;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;

                // ПЛАВНО ОНОВЛЮЄМО ІДЕАЛЬНИЙ КУТ
                this.idealAlpha += diff * 0.1;

                // Персонаж дивиться на ціль
                const lookPos = this.currentTarget.mesh.position.clone();
                lookPos.y = this.player.mesh.position.y;
                this.player.mesh.lookAt(lookPos);
            } else {
                // Ворог помер
                this.currentTarget.setTargeted(false);
                this.setLockTarget(null);
            }
        }

        // Жорстко передаємо ідеальні кути в реальну камеру. Ніякої інерції та скачків.
        this.camera.alpha = this.idealAlpha;
        this.camera.beta = this.idealBeta;

        // ==========================================
        // 🚨 КАПКАН 2: Аналізатор різких скачків кутів або позиції
        // ==========================================
        const deltaAlpha = Math.abs(this.idealAlpha - this.lastAlpha);
        const deltaBeta = Math.abs(this.idealBeta - this.lastBeta);
        const deltaPos = Vector3.Distance(this.camRoot.position, this.lastCamPos);

        // Ігноруємо нормалізацію кола для логера (щоб не спамив при dAlpha ~ 6.28)
        if (deltaAlpha > 0.15 && deltaAlpha < 6.0 || deltaBeta > 0.15) {
            // console.warn(`📐 [СКАЧОК КУТІВ] dAlpha: ${deltaAlpha.toFixed(3)}, dBeta: ${deltaBeta.toFixed(3)} | Target: ${this.currentTarget ? "ON" : "OFF"}`);
        }
        if (deltaPos > 0.5 && this.lastCamPos.length() > 0) {
           // console.error(`🏃 [СКАЧОК ГРАВЦЯ] Якір змістився на ${deltaPos.toFixed(2)}м! Перевір колізії гравця.`);
        }

        this.lastAlpha = this.idealAlpha;
        this.lastBeta = this.idealBeta;
        this.lastCamPos = this.camRoot.position.clone();


        // --- 3. СМАРТ-РЕЙКАСТ КОЛІЗІЯ ---
        // Ручний розрахунок ідеального напрямку (щоб не брати збиті дані з матриці)
        const alpha = this.idealAlpha;
        const beta = this.idealBeta;
        const dirX = Math.cos(alpha) * Math.sin(beta);
        const dirY = Math.cos(beta);
        const dirZ = Math.sin(alpha) * Math.sin(beta);
        const direction = new Vector3(dirX, dirY, dirZ);

        const ray = new Ray(this.camRoot.position, direction, this.DEFAULT_RADIUS);

        const hit = this.scene.pickWithRay(ray, (mesh) => {
            if (!mesh.checkCollisions) return false;
            // Ігноруємо свого гравця
            if (mesh === this.player.mesh || mesh.isDescendantOf(this.player.mesh)) return false;
            // Ігноруємо ворогів
            if (mesh.name.toLowerCase().includes("dummy")) return false;
            return true;
        });

        if (hit && hit.pickedPoint) {
            this.targetRadius = Math.max(this.MIN_RADIUS, hit.distance - 0.2);

            // ==========================================
            // 🚨 КАПКАН 3: Жорстка колізія променя
            // ==========================================
            if (Math.abs(this.camera.radius - this.targetRadius) > 1.0) {
                // console.log(`💥 [КОЛІЗІЯ КАМЕРИ] Врізались у: "${hit.pickedMesh?.name}". Радіус -> ${this.targetRadius.toFixed(2)}`);
            }
        } else {
            this.targetRadius = this.DEFAULT_RADIUS;
        }

        // Пружний радіус
        this.camera.radius = Scalar.Lerp(this.camera.radius, this.targetRadius, 0.3);
    }
}