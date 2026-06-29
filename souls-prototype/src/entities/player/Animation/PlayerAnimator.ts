// src/entities/player/animation/PlayerAnimator.ts

import { AnimationGroup, Scene, AnimationPropertiesOverride } from "@babylonjs/core";
import { BaseAnimations } from "./BaseAnimations";
import { CombatAnimations } from "./CombatAnimations";

export class PlayerAnimator {
    private animations: Record<string, AnimationGroup> = {};
    private currentAnimation: AnimationGroup | null = null;
    private scene: Scene;

    public base: BaseAnimations;
    public combat: CombatAnimations;

    constructor(scene: Scene, animationGroups: AnimationGroup[]) {
        this.scene = scene;
        this.setupBlending();
        this.loadAnimations(animationGroups);

        const playFn = (name: string, loop?: boolean, speed?: number, onComplete?: () => void) => {
            this.play(name, loop, speed, onComplete);
        };

        this.base = new BaseAnimations(playFn);
        this.combat = new CombatAnimations(playFn);
    }

    private setupBlending() {
        if (!this.scene.animationPropertiesOverride) {
            this.scene.animationPropertiesOverride = new AnimationPropertiesOverride();
        }
        this.scene.animationPropertiesOverride.enableBlending = true;
        this.scene.animationPropertiesOverride.blendingSpeed = 0.05;
        this.scene.animationPropertiesOverride.loopMode = 1;
    }

    private loadAnimations(groups: AnimationGroup[]) {
        // НОВЕ: Логуємо всі доступні імена анімацій
        console.log("Доступні імена анімацій в Аніматорі:");
        const animNames = groups.map(g => g.name);
        console.log(animNames);

        groups.forEach(anim => {
            this.animations[anim.name] = anim;
            anim.stop();
        });
    }

    private play(name: string, loop: boolean = false, speed: number = 1.0, onComplete?: () => void) {
        // Захист: спробуємо знайти анімацію з суфіксом _clone, якщо звичайної немає
        let anim = this.animations[name];

        if (!anim && this.animations[name + "_clone"]) {
            anim = this.animations[name + "_clone"];
            console.log(`🔄 Використано клон анімації: ${name}_clone`);
        }

        if (!anim) {
            // Розширене попередження з підказкою
            console.warn(`⚠️ Анімація не знайдена: ${name}. Перевірте лог вище на наявність правильного імені.`);
            if (onComplete) onComplete();
            return;
        }

        if (this.currentAnimation === anim) {
            anim.speedRatio = speed;
            return;
        }

        if (this.currentAnimation) {
            this.currentAnimation.stop();
        }

        anim.play(loop);
        anim.speedRatio = speed;
        this.currentAnimation = anim;

        if (onComplete) {
            anim.onAnimationEndObservable.addOnce(() => {
                onComplete();
            });
        }
    }
}