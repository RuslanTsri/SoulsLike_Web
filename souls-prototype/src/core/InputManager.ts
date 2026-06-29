export class InputManager {
    public keys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false, Space: false, KeyC: false };

    public onRollTrigger: () => void = () => {};
    public onJumpTrigger: () => void = () => {};

    public onAttackTrigger: () => void = () => {};

    // НОВЕ: Тригери для системи захвату
    public onTargetLockTrigger: () => void = () => {};
    public onTargetSwitchTrigger: () => void = () => {};

    private spacePressTime = 0;
    private lastSpaceReleaseTime = 0;
    private wasRunning = false;

    constructor() {
        window.addEventListener("keydown", (e) => this.handleKeyDown(e));
        window.addEventListener("keyup", (e) => this.handleKeyUp(e));

        window.addEventListener("mousedown", (e) => {if (e.button === 0) this.onAttackTrigger();});
    }

    private handleKeyDown(e: KeyboardEvent) {
        const code = e.code;

        // НОВЕ: Логіка захвату (кнопки T або E)
        if (!e.repeat && (code === "KeyT" || code === "KeyE")) {
            if (e.shiftKey) {
                this.onTargetSwitchTrigger(); // Shift+T для перемикання
            } else {
                this.onTargetLockTrigger();   // T для захвату/відміни
            }
        }

        if (code in this.keys) {
            if (code === "KeyC" && !this.keys.KeyC) this.onRollTrigger();
            if (code === "Space" && !this.keys.Space) {
                this.spacePressTime = performance.now();
                if (this.wasRunning && performance.now() - this.lastSpaceReleaseTime < 300) {
                    this.onJumpTrigger();
                    this.wasRunning = false;
                }
            }
            this.keys[code as keyof typeof this.keys] = true;
        }
    }

    private handleKeyUp(e: KeyboardEvent) {
        const code = e.code;
        if (code in this.keys) {
            if (code === "Space" && this.isRunning()) {
                this.wasRunning = true;
                this.lastSpaceReleaseTime = performance.now();
            }
            this.keys[code as keyof typeof this.keys] = false;
        }
    }

    public isRunning(): boolean {
        return this.keys.Space && (performance.now() - this.spacePressTime > 250);
    }
}