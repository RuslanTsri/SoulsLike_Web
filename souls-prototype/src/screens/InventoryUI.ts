// src/ui/screens/InventoryUI.ts

export class InventoryUI {
    public isVisible: boolean = false;
    private container: HTMLDivElement | null = null;
    private onCloseCallback: (() => void) | null = null;

    public init() {
        if (this.container) return;

        // 1. Створюємо головний контейнер-обгортку
        this.container = document.createElement('div');
        this.container.id = 'inventory-ui-container';
        this.container.style.display = 'none';
        this.container.style.position = 'absolute';
        this.container.style.top = '0';
        this.container.style.left = '0';
        this.container.style.width = '100%';
        this.container.style.height = '100%';
        this.container.style.zIndex = '200'; // Має бути поверх усього

        // 2. Вставляємо HTML та CSS (ваш макет)
        this.container.innerHTML = `
            <style>
                .inv-overlay {
                    position: fixed;
                    top: 0; left: 0; width: 100%; height: 100%;
                    background: rgba(0, 0, 0, 0.7);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    backdrop-filter: blur(3px);
                    font-family: "Georgia", serif;
                    color: #b3a68d;
                    user-select: none;
                }

                .inventory-window {
                    width: 1100px;
                    height: 650px;
                    background: linear-gradient(180deg, rgba(25, 25, 25, 0.95) 0%, rgba(10, 10, 10, 0.95) 100%);
                    border: 2px solid #5a4b2c;
                    box-shadow: 0 0 40px rgba(0, 0, 0, 1), inset 0 0 20px rgba(0,0,0,0.8);
                    display: flex;
                    flex-direction: column;
                    position: relative;
                }

                /* Кнопка закриття (X) */
                .close-btn {
                    position: absolute;
                    top: 15px;
                    right: 15px;
                    width: 30px;
                    height: 30px;
                    background: transparent;
                    border: 2px solid #5a4b2c;
                    color: #d4af37;
                    font-size: 20px;
                    font-weight: bold;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    cursor: pointer;
                    z-index: 10;
                    transition: 0.2s;
                }
                
                .close-btn:hover {
                    background: rgba(212, 175, 55, 0.2);
                    border-color: #d4af37;
                    color: #fff;
                    box-shadow: 0 0 10px rgba(212, 175, 55, 0.5);
                }

                .header {
                    padding: 15px 30px;
                    border-bottom: 1px solid #5a4b2c;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: linear-gradient(90deg, transparent, rgba(90, 75, 44, 0.1), transparent);
                }

                .title {
                    font-size: 26px;
                    color: #d4af37;
                    margin: 0;
                    letter-spacing: 4px;
                    text-shadow: 2px 2px 4px #000;
                    text-transform: uppercase;
                }

                .tabs { display: flex; gap: 5px; }

                .tab {
                    background: transparent;
                    border: none;
                    border-bottom: 2px solid transparent;
                    color: #6e6453;
                    padding: 5px 15px;
                    font-size: 16px;
                    font-family: inherit;
                    cursor: pointer;
                    transition: 0.3s;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                }

                .tab:hover { color: #d4af37; }

                .tab.active {
                    color: #d4af37;
                    border-bottom: 2px solid #d4af37;
                    text-shadow: 0 0 8px rgba(212, 175, 55, 0.4);
                }

                .body-content {
                    display: flex;
                    flex: 1;
                    overflow: hidden;
                }

                .column-title {
                    font-size: 14px;
                    color: #6e6453;
                    text-align: center;
                    letter-spacing: 2px;
                    margin-top: 10px;
                    margin-bottom: 20px;
                    text-transform: uppercase;
                }

                /* 1. Лялька персонажа (Diablo Style) */
                .equipment-panel {
                    flex: 1.2;
                    border-right: 1px solid #332a1a;
                    padding: 20px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    background: radial-gradient(circle at center, rgba(30,30,30,0.5) 0%, transparent 70%);
                }

                .paper-doll {
                    display: grid;
                    grid-template-columns: 70px 80px 70px;
                    grid-template-rows: 80px 160px 80px;
                    gap: 15px;
                    position: relative;
                }

                /* 2. Рюкзак (Центр) */
                .inventory-grid-panel {
                    flex: 1.5;
                    padding: 20px;
                    overflow-y: auto;
                }

                .grid {
                    display: grid;
                    grid-template-columns: repeat(5, 75px);
                    gap: 8px;
                    justify-content: center;
                }

                /* 3. Деталі предмета (Права панель) */
                .details-panel {
                    flex: 1.3;
                    border-left: 1px solid #332a1a;
                    padding: 25px;
                    display: flex;
                    flex-direction: column;
                    background: rgba(0, 0, 0, 0.4);
                }

                /* СЛОТИ ПРЕДМЕТІВ */
                .slot {
                    background: #111;
                    border: 1px solid #4a3e23;
                    box-shadow: inset 0 0 15px rgba(0,0,0,1);
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    cursor: pointer;
                    font-size: 32px;
                    transition: 0.2s;
                    position: relative;
                }

                .slot:hover {
                    border-color: #8c7644;
                    background: #1a1a1a;
                    box-shadow: 0 0 10px rgba(212, 175, 55, 0.2), inset 0 0 10px rgba(0,0,0,1);
                }

                .slot.active {
                    border-color: #d4af37;
                    background: rgba(212, 175, 55, 0.05);
                    box-shadow: 0 0 15px rgba(212, 175, 55, 0.3), inset 0 0 20px rgba(0,0,0,0.8);
                }

                .slot-head { grid-column: 2; grid-row: 1; height: 80px; }
                .slot-amulet { grid-column: 3; grid-row: 1; width: 45px; height: 45px; align-self: end; justify-self: center; font-size: 20px; border-radius: 50%; }
                .slot-ring { grid-column: 1; grid-row: 1; width: 45px; height: 45px; align-self: end; justify-self: center; font-size: 20px; border-radius: 50%; }

                .slot-weapon-l { grid-column: 1; grid-row: 2; height: 160px; } 
                .slot-chest { grid-column: 2; grid-row: 2; height: 160px; } 
                .slot-weapon-r { grid-column: 3; grid-row: 2; height: 160px; } 

                .slot-gloves { grid-column: 1; grid-row: 3; height: 80px; }
                .slot-legs { grid-column: 2; grid-row: 3; height: 80px; }
                .slot-boots { grid-column: 3; grid-row: 3; height: 80px; }

                .empty-mark {
                    opacity: 0.15;
                    font-size: 0.4em;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    position: absolute;
                    pointer-events: none;
                }

                /* ПАНЕЛЬ ДЕТАЛЕЙ (ЛОР ТА СТАТИ) */
                .item-name {
                    font-size: 24px;
                    color: #d4af37;
                    margin: 0 0 5px 0;
                    text-shadow: 1px 1px 2px #000;
                }

                .item-type {
                    color: #7a7a7a;
                    font-size: 14px;
                    margin-bottom: 20px;
                    border-bottom: 1px solid #332a1a;
                    padding-bottom: 15px;
                }

                .stats-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 10px 20px;
                    margin-bottom: 25px;
                }

                .stat-box { display: flex; flex-direction: column; }
                .stat-label { font-size: 12px; color: #6e6453; text-transform: uppercase; }
                .stat-value { font-size: 18px; color: #e0e0e0; }
                .stat-value.bonus { color: #5b8c5a; } 

                .item-lore {
                    font-size: 14px;
                    color: #9e937d;
                    font-style: italic;
                    line-height: 1.6;
                    flex: 1;
                    overflow-y: auto;
                    padding-right: 10px;
                }

                .action-btn {
                    margin-top: 15px;
                    padding: 12px;
                    background: rgba(20, 20, 20, 0.8);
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

                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-track { background: #0a0a0a; }
                ::-webkit-scrollbar-thumb { background: #4a3e23; }
                ::-webkit-scrollbar-thumb:hover { background: #6e5c32; }

            </style>
            
            <div class="inv-overlay">
                <div class="inventory-window">
                    
                    <button class="close-btn" id="inv-close-btn">X</button>

                    <div class="header">
                        <h2 class="title">Спорядження</h2>
                        <div class="tabs">
                            <button class="tab active">Усе</button>
                            <button class="tab">Зброя</button>
                            <button class="tab">Броня</button>
                            <button class="tab">Різне</button>
                        </div>
                    </div>

                    <div class="body-content">
                        
                        <!-- 1. ЕКІПІРУВАННЯ (Diablo Style) -->
                        <div class="equipment-panel">
                            <div class="column-title">Надіто</div>
                            <div class="paper-doll">
                                <div class="slot slot-ring"><span class="empty-mark">Кільце</span></div>
                                <div class="slot slot-head">🪖</div>
                                <div class="slot slot-amulet"><span class="empty-mark">Амулет</span></div>
                                
                                <div class="slot slot-weapon-l active">🗡️</div>
                                <div class="slot slot-chest">🛡️</div>
                                <div class="slot slot-weapon-r"><span class="empty-mark">Щит</span></div>
                                
                                <div class="slot slot-gloves"><span class="empty-mark">Руки</span></div>
                                <div class="slot slot-legs"><span class="empty-mark">Ноги</span></div>
                                <div class="slot slot-boots">👢</div>
                            </div>
                        </div>

                        <!-- 2. РЮКЗАК (Сітка) -->
                        <div class="inventory-grid-panel">
                            <div class="column-title">Рюкзак (12/30)</div>
                            <div class="grid" id="player-inventory-grid">
                                <div class="slot">🍎</div>
                                <div class="slot">🧪</div>
                                <div class="slot">📜</div>
                                <div class="slot">🗝️</div>
                                <div class="slot">🗡️</div>
                            </div>
                        </div>

                        <!-- 3. ДЕТАЛІ ПРЕДМЕТА -->
                        <div class="details-panel">
                            <h3 class="item-name">Іржавий Меч Забуття</h3>
                            <div class="item-type">Прямий меч / Вага: 3.5</div>
                            
                            <div class="stats-grid">
                                <div class="stat-box">
                                    <span class="stat-label">Фіз. Атака</span>
                                    <span class="stat-value">45 <span class="bonus">+ 12</span></span>
                                </div>
                                <div class="stat-box">
                                    <span class="stat-label">Маг. Атака</span>
                                    <span class="stat-value">0</span>
                                </div>
                                <div class="stat-box">
                                    <span class="stat-label">Вимоги (Сил)</span>
                                    <span class="stat-value">12</span>
                                </div>
                                <div class="stat-box">
                                    <span class="stat-label">Міцність</span>
                                    <span class="stat-value">25 / 40</span>
                                </div>
                            </div>

                            <div class="item-lore">
                                Цей клинок колись належав лицарю, що відправився у Глибини в пошуках відповідей. Час і сирість з'їли метал, але на лезі все ще можна помітити ледь помітні рунічні гравіювання. <br><br>
                                Зброя погано піддається заточуванню, проте її вага дозволяє пробивати легку броню здичавілих мерців.
                            </div>

                            <button class="action-btn">Зняти зброю</button>
                        </div>

                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(this.container);

        // Обробник для кнопки закриття
        const closeBtn = document.getElementById('inv-close-btn');
        if (closeBtn) {
            closeBtn.onclick = () => {
                if (this.onCloseCallback) {
                    this.onCloseCallback();
                }
            };
        }

        // Генеруємо порожні слоти для сітки
        const playerGrid = document.getElementById('player-inventory-grid');
        if (playerGrid) {
            for (let i = 0; i < 25; i++) {
                const cell = document.createElement('div');
                cell.className = 'slot';
                playerGrid.appendChild(cell);
            }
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