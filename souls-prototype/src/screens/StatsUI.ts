// src/screens/StatsUI.ts
import { CharacterStats } from "../entities/base/CharacterStats";

export class StatsUI {
    public isVisible: boolean = false;
    private container: HTMLDivElement | null = null;
    private onCloseCallback: (() => void) | null = null;

    public init() {
        if (this.container) return;

        // Створюємо головний контейнер
        this.container = document.createElement('div');
        this.container.id = 'stats-ui-container';
        this.container.style.display = 'none';
        this.container.style.position = 'absolute';
        this.container.style.top = '0';
        this.container.style.left = '0';
        this.container.style.width = '100%';
        this.container.style.height = '100%';
        this.container.style.zIndex = '200';

        this.container.innerHTML = `
            <style>
                .stats-overlay {
                    position: fixed;
                    top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0, 0, 0, 0.85);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    backdrop-filter: blur(4px);
                    font-family: "Georgia", serif;
                    color: #b3a68d;
                    user-select: none;
                }

                .stats-window {
                    width: 1200px;
                    height: 700px;
                    background: linear-gradient(180deg, rgba(20, 20, 20, 0.95) 0%, rgba(5, 5, 5, 0.95) 100%);
                    border: 1px solid #4a3e23;
                    box-shadow: 0 0 50px rgba(0, 0, 0, 1), inset 0 0 30px rgba(0,0,0,0.8);
                    display: flex;
                    flex-direction: column;
                    position: relative;
                    padding: 20px 40px;
                }

                .close-btn {
                    position: absolute;
                    top: 20px;
                    right: 20px;
                    width: 35px;
                    height: 35px;
                    background: transparent;
                    border: 1px solid #5a4b2c;
                    color: #d4af37;
                    font-size: 18px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    cursor: pointer;
                    transition: 0.2s;
                }

                .close-btn:hover {
                    background: rgba(212, 175, 55, 0.2);
                    color: #fff;
                }

                .header {
                    border-bottom: 1px solid #332a1a;
                    padding-bottom: 15px;
                    margin-bottom: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 15px;
                }

                .header-left { display: flex; align-items: center; gap: 15px; }

                .title {
                    font-size: 28px;
                    color: #d4af37;
                    margin: 0;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                }

                .subtitle {
                    font-size: 16px;
                    color: #9e937d;
                }

                .stats-body {
                    display: flex;
                    flex: 1;
                    gap: 50px;
                }

                .stats-col {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }

                .section-title {
                    font-size: 16px;
                    color: #d4af37;
                    margin: 25px 0 10px 0;
                    border-bottom: 1px solid rgba(90, 75, 44, 0.4);
                    padding-bottom: 5px;
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .section-title:first-child { margin-top: 0; }

                .stat-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 6px 5px;
                    font-size: 15px;
                    border-bottom: 1px solid transparent;
                }

                .stat-label {
                    color: #9e937d;
                }

                .stat-value {
                    font-family: monospace;
                    font-size: 16px;
                    color: #e0e0e0;
                    min-width: 60px;
                    text-align: right;
                }

                .exp-bar-wrap {
                    height: 8px;
                    background: rgba(255,255,255,0.08);
                    border: 1px solid #4a3e23;
                    margin-top: 6px;
                    margin-bottom: 15px;
                }

                .exp-bar-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #5c85d6, #8fb2f0);
                }
            </style>

            <div class="stats-overlay">
                <div class="stats-window">
                    <button class="close-btn" id="stats-close-btn">X</button>

                    <div class="header">
                        <div class="header-left">
                            <span style="font-size: 30px;">🩸</span>
                            <h2 class="title" id="stats-char-name">Характеристики</h2>
                        </div>
                        <span class="subtitle" id="stats-char-class"></span>
                    </div>

                    <div class="stats-body">
                        <!-- КОЛОНКА 1: Рівень та Атрибути -->
                        <div class="stats-col">
                            <div class="stat-row" style="margin-bottom: 5px;">
                                <span class="stat-label" style="color: #e0e0e0;">Рівень</span>
                                <span class="stat-value" id="stat-level">1</span>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Досвід</span>
                                <span class="stat-value" id="stat-exp">0 / 0</span>
                            </div>
                            <div class="exp-bar-wrap"><div class="exp-bar-fill" id="stat-exp-bar" style="width:0%"></div></div>

                            <div class="section-title">✨ Атрибути</div>
                            <div class="stat-row"><span class="stat-label">Сила (STR)</span><span class="stat-value" id="stat-str">0</span></div>
                            <div class="stat-row"><span class="stat-label">Спритність (AGI)</span><span class="stat-value" id="stat-agi">0</span></div>
                            <div class="stat-row"><span class="stat-label">Життєва сила (VIT)</span><span class="stat-value" id="stat-vit">0</span></div>
                            <div class="stat-row"><span class="stat-label">Витривалість (END)</span><span class="stat-value" id="stat-end">0</span></div>
                            <div class="stat-row"><span class="stat-label">Дух (SPR)</span><span class="stat-value" id="stat-spr">0</span></div>
                            <div class="stat-row"><span class="stat-label">Стійкість (RES)</span><span class="stat-value" id="stat-res">0</span></div>
                            <div class="stat-row"><span class="stat-label">Віра (FAI)</span><span class="stat-value" id="stat-fai">0</span></div>
                        </div>

                        <!-- КОЛОНКА 2: Базові показники -->
                        <div class="stats-col">
                            <div class="section-title">⚱️ Базові показники</div>
                            <div class="stat-row"><span class="stat-label">ОЗ (HP)</span><span class="stat-value" id="stat-hp">0 / 0</span></div>
                            <div class="stat-row"><span class="stat-label">ОМ (MP)</span><span class="stat-value" id="stat-mp">0 / 0</span></div>
                            <div class="stat-row"><span class="stat-label">Витривалість (стаміна)</span><span class="stat-value" id="stat-stamina">0 / 0</span></div>

                            <div class="section-title" style="margin-top: 40px;">🗡️ Сила атаки</div>
                            <div class="stat-row"><span class="stat-label">Фізична атака</span><span class="stat-value" id="stat-phys-atk">0</span></div>
                            <div class="stat-row"><span class="stat-label">Магічна атака</span><span class="stat-value" id="stat-mag-atk">0</span></div>
                            <div class="stat-row"><span class="stat-label">Шанс кр. удару (фіз.)</span><span class="stat-value" id="stat-phys-crit-chance">0%</span></div>
                            <div class="stat-row"><span class="stat-label">Кр. урон (фіз.)</span><span class="stat-value" id="stat-phys-crit-dmg">0%</span></div>
                        </div>

                        <!-- КОЛОНКА 3: Захист -->
                        <div class="stats-col">
                            <div class="section-title">🛡️ Захист</div>
                            <div class="stat-row"><span class="stat-label">Фізичний захист</span><span class="stat-value" id="stat-phys-def">0</span></div>
                            <div class="stat-row"><span class="stat-label">Магічний захист</span><span class="stat-value" id="stat-mag-def">0</span></div>

                            <div class="section-title" style="margin-top: 20px;">✦ Магія</div>
                            <div class="stat-row"><span class="stat-label">Шанс кр. удару (маг.)</span><span class="stat-value" id="stat-mag-crit-chance">0%</span></div>
                            <div class="stat-row"><span class="stat-label">Кр. урон (маг.)</span><span class="stat-value" id="stat-mag-crit-dmg">0%</span></div>

                            <div class="section-title" style="margin-top: 20px;">⚔️ Спорядження</div>
                            <div class="stat-row"><span class="stat-label">Рівень екіпіровки</span><span class="stat-value" id="stat-gear">0</span></div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(this.container);

        const closeBtn = document.getElementById('stats-close-btn');
        if (closeBtn) {
            closeBtn.onclick = () => {
                if (this.onCloseCallback) {
                    this.onCloseCallback();
                }
            };
        }
    }

    /** Заповнює вікно реальними даними обраного персонажа. */
    private render(stats: CharacterStats) {
        if (!this.container) return;

        const setText = (id: string, value: string) => {
            const el = this.container!.querySelector(`#${id}`);
            if (el) el.textContent = value;
        };

        setText('stats-char-name', stats.name);
        setText('stats-char-class', stats.charClass);

        setText('stat-level', String(stats.level));
        setText('stat-exp', `${Math.floor(stats.currentExp)} / ${stats.maxExp}`);
        const expBar = this.container.querySelector('#stat-exp-bar') as HTMLDivElement | null;
        if (expBar) {
            const pct = Math.min(100, (stats.currentExp / stats.maxExp) * 100);
            expBar.style.width = `${pct}%`;
        }

        setText('stat-str', String(stats.strength));
        setText('stat-agi', String(stats.agility));
        setText('stat-vit', String(stats.health));
        setText('stat-end', String(stats.endurance));
        setText('stat-spr', String(stats.spirit));
        setText('stat-res', String(stats.resistance));
        setText('stat-fai', String(stats.faith));

        setText('stat-hp', `${Math.round(stats.currentHp)} / ${stats.maxHp}`);
        setText('stat-mp', `${Math.round(stats.currentMp)} / ${stats.maxMp}`);
        setText('stat-stamina', `${Math.round(stats.currentStamina)} / ${stats.maxStamina}`);

        setText('stat-phys-atk', String(Math.round(stats.physAttack)));
        setText('stat-mag-atk', String(Math.round(stats.magAttack)));
        setText('stat-phys-crit-chance', `${stats.physCritChance.toFixed(1)}%`);
        setText('stat-phys-crit-dmg', `${stats.physCritDamage.toFixed(0)}%`);

        setText('stat-phys-def', String(Math.round(stats.physDefense)));
        setText('stat-mag-def', String(Math.round(stats.magDefense)));
        setText('stat-mag-crit-chance', `${stats.magCritChance.toFixed(1)}%`);
        setText('stat-mag-crit-dmg', `${stats.magCritDamage.toFixed(0)}%`);

        setText('stat-gear', String(stats.gearLevel));
    }

    public show(stats: CharacterStats, onClose: () => void) {
        if (!this.container) this.init();
        this.render(stats);
        this.onCloseCallback = onClose;
        this.container!.style.display = 'block';
        this.isVisible = true;
    }

    public hide() {
        if (this.container) {
            this.container.style.display = 'none';
        }
        this.isVisible = false;
    }
}
