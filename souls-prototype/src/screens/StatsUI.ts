// src/ui/screens/StatsUI.ts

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
                    background: rgba(0, 0, 0, 0.85); /* Темніший фон для фокусу на статах */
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
                    gap: 15px;
                }

                .title {
                    font-size: 28px;
                    color: #d4af37;
                    margin: 0;
                    letter-spacing: 2px;
                    text-transform: uppercase;
                }

                /* ==========================================
                   ТРИ КОЛОНКИ (ELDEN RING STYLE)
                   ========================================== */
                .stats-body {
                    display: flex;
                    flex: 1;
                    gap: 50px; /* Відстань між колонками */
                }

                .stats-col {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }

                /* Заголовки секцій (напр. "Base Stats", "Attack Power") */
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

                /* Рядки зі статами */
                .stat-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 6px 5px;
                    font-size: 15px;
                    border-bottom: 1px solid transparent;
                }

                /* Ефект наведення (особливо для лівої колонки, де можна качати рівень) */
                .stat-row.interactive:hover {
                    background: rgba(212, 175, 55, 0.05);
                    border-bottom: 1px solid rgba(212, 175, 55, 0.2);
                    cursor: pointer;
                }

                .stat-label {
                    color: #9e937d;
                }

                .stat-values {
                    display: flex;
                    align-items: center;
                    gap: 15px;
                    font-family: monospace; /* Цифри краще читаються */
                    font-size: 16px;
                }

                .val-current { color: #e0e0e0; min-width: 40px; text-align: right; }
                .val-arrow { color: #5a4b2c; font-size: 14px; }
                .val-new { color: #5c85d6; min-width: 40px; text-align: right; } /* Синій колір покращення як в ER */
                
                /* Виділення зміненого стату */
                .val-new.changed { font-weight: bold; text-shadow: 0 0 5px rgba(92, 133, 214, 0.5); }

                /* Блок кнопок внизу першої колонки */
                .action-btn {
                    margin-top: auto; /* Притискає кнопку до низу */
                    padding: 12px;
                    background: transparent;
                    border: 1px solid #5a4b2c;
                    color: #d4af37;
                    font-family: inherit;
                    font-size: 16px;
                    letter-spacing: 2px;
                    cursor: pointer;
                    transition: 0.2s;
                    text-transform: uppercase;
                }

                .action-btn:hover {
                    background: rgba(212, 175, 55, 0.1);
                    box-shadow: 0 0 10px rgba(212, 175, 55, 0.2);
                }

            </style>
            
            <div class="stats-overlay">
                <div class="stats-window">
                    <button class="close-btn" id="stats-close-btn">X</button>

                    <div class="header">
                        <span style="font-size: 30px;">🩸</span>
                        <h2 class="title">Підвищення рівня</h2>
                    </div>

                    <div class="stats-body">
                        
                        <!-- КОЛОНКА 1: Рівень та Атрибути -->
                        <div class="stats-col">
                            <div class="stat-row" style="margin-bottom: 15px;">
                                <span class="stat-label" style="color: #e0e0e0;">Рівень</span>
                                <div class="stat-values">
                                    <span class="val-current">12</span>
                                    <span class="val-arrow">→</span>
                                    <span class="val-new changed">13</span>
                                </div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Досвід</span>
                                <span class="val-current">1450</span>
                            </div>
                            <div class="stat-row" style="margin-bottom: 25px;">
                                <span class="stat-label">Потрібно для рівня</span>
                                <span class="val-current">2100</span>
                            </div>

                            <div class="section-title">✨ Атрибути</div>
                            
                            <div class="stat-row interactive">
                                <span class="stat-label">Життєва сила (VIT)</span>
                                <div class="stat-values"><span class="val-current">15</span> <span class="val-arrow">→</span> <span class="val-new">15</span></div>
                            </div>
                            <div class="stat-row interactive">
                                <span class="stat-label">Інтелект (INT)</span>
                                <div class="stat-values"><span class="val-current">10</span> <span class="val-arrow">→</span> <span class="val-new">10</span></div>
                            </div>
                            <div class="stat-row interactive">
                                <span class="stat-label">Витривалість (END)</span>
                                <div class="stat-values"><span class="val-current">12</span> <span class="val-arrow">→</span> <span class="val-new">12</span></div>
                            </div>
                            <div class="stat-row interactive">
                                <span class="stat-label">Сила (STR)</span>
                                <div class="stat-values"><span class="val-current">16</span> <span class="val-arrow">→</span> <span class="val-new changed">17</span></div>
                            </div>
                            <div class="stat-row interactive">
                                <span class="stat-label">Спритність (AGI)</span>
                                <div class="stat-values"><span class="val-current">14</span> <span class="val-arrow">→</span> <span class="val-new">14</span></div>
                            </div>
                            <div class="stat-row interactive">
                                <span class="stat-label">Віра (FAI)</span>
                                <div class="stat-values"><span class="val-current">9</span> <span class="val-arrow">→</span> <span class="val-new">9</span></div>
                            </div>

                            <button class="action-btn">Підтвердити</button>
                        </div>

                        <!-- КОЛОНКА 2: Базові параметри та Атака -->
                        <div class="stats-col">
                            <div class="section-title">⚱️ Базові показники</div>
                            <div class="stat-row">
                                <span class="stat-label">ОЗ (HP)</span>
                                <div class="stat-values"><span class="val-current">450</span> <span class="val-arrow">→</span> <span class="val-new">450</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">ОМ (MP)</span>
                                <div class="stat-values"><span class="val-current">120</span> <span class="val-arrow">→</span> <span class="val-new">120</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Витривалість</span>
                                <div class="stat-values"><span class="val-current">110</span> <span class="val-arrow">→</span> <span class="val-new">110</span></div>
                            </div>
                            <div class="stat-row" style="margin-top: 15px;">
                                <span class="stat-label">Вантаж</span>
                                <div class="stat-values"><span class="val-current">45.0</span> <span class="val-arrow">→</span> <span class="val-new">45.0</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Баланс</span>
                                <div class="stat-values"><span class="val-current">15</span> <span class="val-arrow">→</span> <span class="val-new">15</span></div>
                            </div>

                            <div class="section-title" style="margin-top: 40px;">🗡️ Сила атаки</div>
                            <div class="stat-row">
                                <span class="stat-label">Пр. зброя 1</span>
                                <div class="stat-values"><span class="val-current">184</span> <span class="val-arrow">→</span> <span class="val-new changed">192</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Пр. зброя 2</span>
                                <div class="stat-values"><span class="val-current">40</span> <span class="val-arrow">→</span> <span class="val-new">40</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Лів. зброя 1</span>
                                <div class="stat-values"><span class="val-current">40</span> <span class="val-arrow">→</span> <span class="val-new">40</span></div>
                            </div>
                        </div>

                        <!-- КОЛОНКА 3: Захист та Опори -->
                        <div class="stats-col">
                            <div class="section-title">🛡️ Захист / Поглинання</div>
                            <div class="stat-row">
                                <span class="stat-label">Фізичний</span>
                                <div class="stat-values"><span class="val-current">19.1</span> <span class="val-arrow">→</span> <span class="val-new changed">21.5</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Ударний</span>
                                <div class="stat-values"><span class="val-current">18.0</span> <span class="val-arrow">→</span> <span class="val-new">18.0</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Рублячий</span>
                                <div class="stat-values"><span class="val-current">19.5</span> <span class="val-arrow">→</span> <span class="val-new">19.5</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Колючий</span>
                                <div class="stat-values"><span class="val-current">19.1</span> <span class="val-arrow">→</span> <span class="val-new">19.1</span></div>
                            </div>
                            <div class="stat-row" style="margin-top: 10px;">
                                <span class="stat-label">Магічний</span>
                                <div class="stat-values"><span class="val-current">22.1</span> <span class="val-arrow">→</span> <span class="val-new">22.1</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Вогонь</span>
                                <div class="stat-values"><span class="val-current">15.1</span> <span class="val-arrow">→</span> <span class="val-new">15.1</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Блискавка</span>
                                <div class="stat-values"><span class="val-current">13.5</span> <span class="val-arrow">→</span> <span class="val-new">13.5</span></div>
                            </div>

                            <div class="section-title" style="margin-top: 20px;">💪 Опір організму</div>
                            <div class="stat-row">
                                <span class="stat-label">Імунітет (Отрута)</span>
                                <div class="stat-values"><span class="val-current">226</span> <span class="val-arrow">→</span> <span class="val-new">226</span></div>
                            </div>
                            <div class="stat-row">
                                <span class="stat-label">Стійкість (Кровотеча)</span>
                                <div class="stat-values"><span class="val-current">140</span> <span class="val-arrow">→</span> <span class="val-new changed">142</span></div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(this.container);

        // Обробник для кнопки закриття
        const closeBtn = document.getElementById('stats-close-btn');
        if (closeBtn) {
            closeBtn.onclick = () => {
                if (this.onCloseCallback) {
                    this.onCloseCallback();
                }
            };
        }
    }

    public show(onClose: () => void) {
        if (!this.container) this.init();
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