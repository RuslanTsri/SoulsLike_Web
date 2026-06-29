export class CombatAnimations {
    private playAnim: (name: string, loop?: boolean, speed?: number, onComplete?: () => void) => void;

    constructor(playAnim: (name: string, loop?: boolean, speed?: number, onComplete?: () => void) => void) {
        this.playAnim = playAnim;
    }

    /**
     * Універсальний метод для програвання анімацій за ім'ям (використовується в комбо)
     */
    public playAnimation(name: string, onComplete?: () => void) {
        this.playAnim(name, false, 1.0, onComplete);
    }


    public playTargetWalk(keys: any, isRunning: boolean) {
        const speed = isRunning ? 1.5 : 1.0;

        let animName = "New_Walk_1_clone"; // За замовчуванням йдемо вперед
        let finalSpeed = speed;

        if (keys.KeyA) {
            // Якщо натиснуто A + S (вліво і назад), граємо версію _2
            animName = keys.KeyS ? "New_Strafe_Left_2_clone" : "New_Strafe_Left_clone";
        } else if (keys.KeyD) {
            // Якщо натиснуто D + S (вправо і назад), граємо версію _2
            animName = keys.KeyS ? "New_Strafe_Right_2_clone" : "New_Strafe_Right_clone";
        } else if (keys.KeyS) {
            // Якщо просто йдемо назад (без стрейфів)
            // Пускаємо звичайну ходьбу, але задом наперед (від'ємна швидкість!)
            animName = "New_Walk_1_clone";
            finalSpeed = -speed;
        }

        this.playAnim(animName, true, finalSpeed);
    }
}