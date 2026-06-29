export class BaseAnimations {
    private playAnim: (name: string, loop?: boolean, speed?: number, onComplete?: () => void) => void;

    // Налаштування Idle-системи
    private currentIdleAnim: string = "New_Idle_1_clone";
    private idleTimer: number = 0;
    private readonly IDLE_TIMEOUT: number = 30; // 30 секунд до "нудьги"
    private isPlayingFidget: boolean = false;
    private isIdling: boolean = false; // <--- НОВЕ: перевіряє, чи ми вже стоїмо

    constructor(playAnim: (name: string, loop?: boolean, speed?: number, onComplete?: () => void) => void) {
        this.playAnim = playAnim;
    }

    /**
     * Оновлення логіки спокою. Викликається в Player.update()
     */
    public updateIdle(deltaTime: number) {
        // Якщо ми щойно зупинилися — вмикаємо базовий Idle
        if (!this.isIdling) {
            this.playIdle();
            this.isIdling = true;
        }

        if (this.isPlayingFidget) return;

        this.idleTimer += deltaTime;

        if (this.idleTimer >= this.IDLE_TIMEOUT) {
            this.playFidgetAnimation();
            this.idleTimer = 0; // Скидаємо таймер після "нудьги"
        }
    }

    /**
     * Миттєво зупиняє всі таймери та прапорці (викликати при початку руху)
     */
    public interruptEverything() {
        this.isPlayingFidget = false;
        this.isIdling = false; // Скидаємо при будь-якому русі
        this.idleTimer = 0;
    }

    public playIdle() {
        this.isPlayingFidget = false;
        this.idleTimer = 0;
        this.currentIdleAnim = "New_Idle_1_clone";
        this.playAnim(this.currentIdleAnim, true, 1.0);
    }

    private playFidgetAnimation() {
        this.isPlayingFidget = true;

        // Рандом від 2 до 5 для New_Idle_#_clone
        const randomFidgetIndex = Math.floor(Math.random() * 4) + 2;
        const fidgetAnimName = `New_Idle_${randomFidgetIndex}_clone`;

        console.log(`🎭 Idle-варіація: ${fidgetAnimName}`);

        this.playAnim(fidgetAnimName, false, 1.0, () => {
            this.isPlayingFidget = false;
            this.playIdle();
        });
    }

    public playMovement(isRunning: boolean) {
        this.interruptEverything();

        if (isRunning) {
            this.playAnim("New_Run_2_clone", true, 1.0);
        } else {
            // Твоя нова анімація ходьби
            this.playAnim("New_Walk_1_clone", true, 1.2);
        }
    }

    public playJump(onComplete?: () => void) {
        this.interruptEverything();
        // Додаємо onComplete, щоб після завершення рекавері персонаж став в Idle
        this.playAnim("New_Jump_1", false, 1.0, onComplete);
    }


    public playRoll(onComplete: () => void) {
        this.interruptEverything();
        this.playAnim("New_Roll_RM_Z_1_clone", false, 1.0, onComplete);
    }

    public playDeath() {
        this.interruptEverything();

        // Масив з доступними анімаціями смерті
        const deathAnims = [
            "New_Two_Hand_Death_1_clone",
            "New_Two_Hand_Death_2_clone"
        ];

        // Вибираємо випадкову анімацію (0 або 1)
        const randomIndex = Math.floor(Math.random() * deathAnims.length);
        const selectedAnim = deathAnims[randomIndex];

        console.log(`💀 Відіграємо анімацію смерті: ${selectedAnim}`);

        this.playAnim(selectedAnim, false, 1.0);
    }
}