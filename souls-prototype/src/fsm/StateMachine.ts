// src/fsm/StateMachine.ts
export type GameState = 'INTRO' | 'MAIN_MENU' | 'CHARACTER_SELECT' | 'GAMEPLAY';

export class StateMachine {
    public currentState: GameState = 'INTRO';
    private onStateChange: (newState: GameState) => void;

    constructor(onStateChange: (newState: GameState) => void) {
        this.onStateChange = onStateChange;
    }

    public setState(newState: GameState) {
        if (this.currentState === newState) return;
        this.currentState = newState;
        this.onStateChange(newState);
    }
}