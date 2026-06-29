import { AdvancedDynamicTexture, Control, Image, TextBlock, Container } from "@babylonjs/gui";
import { Player } from "../entities/player/Player";
import { Scene, Mesh } from "@babylonjs/core";

export class UIManager {
    private player: Player;
    private adt: AdvancedDynamicTexture;

    private readonly SPRITE_SHEET = "src/assets/ui/spritesheet.png";

    private hpMask!: Container;
    private mpMask!: Container;
    private stMask!: Container;

    private hpText!: TextBlock;
    private mpText!: TextBlock;
    private stText!: TextBlock;

    private levelText!: TextBlock;
    private expText!: TextBlock;

    constructor(player: Player) {
        this.player = player;
        this.adt = AdvancedDynamicTexture.CreateFullscreenUI("UI");
        this.createHUD();
    }
    public showLevelUp(newLevel: number): void {
        const container = document.createElement("div");
        container.style.position = "absolute";
        container.style.top = "15%";
        container.style.width = "100%";
        container.style.textAlign = "center";
        container.style.color = "#d4af37"; // Золотий колір
        container.style.fontFamily = "Georgia, serif"; // Шрифт із засічками
        container.style.fontSize = "42px";
        container.style.textShadow = "0px 0px 10px rgba(212, 175, 55, 0.8), 2px 2px 4px #000";
        container.style.letterSpacing = "8px";
        container.style.textTransform = "uppercase";
        container.style.opacity = "0"; // Починаємо з невидимого
        container.style.transition = "opacity 2s ease-in-out";
        container.style.pointerEvents = "none";

        container.innerText = `НОВИЙ РІВЕНЬ ${newLevel}`;
        document.body.appendChild(container);

        // Плавна поява
        setTimeout(() => container.style.opacity = "1", 100);

        // Плавне зникнення через 4 секунди
        setTimeout(() => {
            container.style.opacity = "0";
            setTimeout(() => container.remove(), 2000);
        }, 4000);
    }
    public showDeathScreen(onRespawn: () => void): void {
        // 1. ЗАХИСТ ВІД СПАМУ: Якщо екран вже є, просто ігноруємо виклик
        if (document.getElementById("death-screen-overlay")) return;

        // 2. ЗВІЛЬНЯЄМО МИШКУ: Щоб гравець міг одразу клікати на кнопки
        if (document.pointerLockElement) {
            document.exitPointerLock();
        }

        const overlay = document.createElement("div");
        overlay.id = "death-screen-overlay"; // ДОДАЄМО ID ДЛЯ ПЕРЕВІРКИ

        overlay.style.position = "absolute";
        overlay.style.inset = "0";
        overlay.style.backgroundColor = "rgba(0, 0, 0, 0)";
        overlay.style.display = "flex";
        overlay.style.flexDirection = "column";
        overlay.style.justifyContent = "center";
        overlay.style.alignItems = "center";
        overlay.style.transition = "background-color 3s ease";
        overlay.style.zIndex = "9999"; // Підняв z-index про всяк випадок

        const deathText = document.createElement("h1");
        deathText.innerText = "ВИ ВМЕРЛИ";
        deathText.style.color = "#8b0000";
        deathText.style.fontFamily = "Georgia, serif";
        deathText.style.fontSize = "80px";
        deathText.style.letterSpacing = "15px";
        deathText.style.textShadow = "0px 0px 20px #ff0000";
        deathText.style.opacity = "0";
        deathText.style.transition = "opacity 3s ease-in-out";
        deathText.style.marginBottom = "40px";
        deathText.style.pointerEvents = "none";

        const respawnBtn = this.createButton("НА СПАВН", () => {
            overlay.remove();
            onRespawn();
        });

        const lobbyBtn = this.createButton("В ЛОББІ (В РОЗРОБЦІ)", () => {
            console.log("Перехід в лоббі...");
        });

        respawnBtn.style.opacity = "0";
        lobbyBtn.style.opacity = "0";
        respawnBtn.style.pointerEvents = "none";
        lobbyBtn.style.pointerEvents = "none";

        overlay.appendChild(deathText);
        overlay.appendChild(respawnBtn);
        overlay.appendChild(lobbyBtn);
        document.body.appendChild(overlay);

        requestAnimationFrame(() => {
            overlay.style.backgroundColor = "rgba(0, 0, 0, 1)";
        });

        setTimeout(() => {
            deathText.style.opacity = "1";
            respawnBtn.style.opacity = "1";
            lobbyBtn.style.opacity = "1";

            respawnBtn.style.pointerEvents = "auto";
            lobbyBtn.style.pointerEvents = "auto";
        }, 1500);
    }

    private createButton(text: string, onClick: () => void): HTMLButtonElement {
        const btn = document.createElement("button");
        btn.innerText = text;
        btn.style.padding = "15px 40px";
        btn.style.margin = "10px";
        btn.style.fontSize = "20px";
        btn.style.fontFamily = "Georgia, serif";
        btn.style.color = "#fff";
        btn.style.backgroundColor = "transparent";
        btn.style.border = "2px solid #555";
        btn.style.cursor = "pointer";

        // ВИПРАВЛЕНО: Чітко розділяємо транзішни, щоб opacity не конфліктувало з кольорами
        btn.style.transition = "opacity 2s ease, border-color 0.3s ease, color 0.3s ease";

        btn.onmouseover = () => {
            btn.style.borderColor = "#8b0000";
            btn.style.color = "#8b0000";
        };
        btn.onmouseout = () => {
            btn.style.borderColor = "#555";
            btn.style.color = "#fff";
        };
        btn.onclick = onClick;

        return btn;
    }
    private createHUD() {
        const container = new Container("hud-container");
        container.width = "612px";
        container.height = "200px";
        container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        container.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        container.left = "20px";
        container.top = "20px";

        container.scaleX = 0.6;
        container.scaleY = 0.6;
        container.transformCenterX = 0;
        container.transformCenterY = 0;

        this.adt.addControl(container);

        const levelCircle = this.cropSprite("level-circle", 15, 155, 155, 15);
        levelCircle.left = "4px";
        levelCircle.top = "0px";
        levelCircle.zIndex = 10;
        container.addControl(levelCircle);

        this.levelText = new TextBlock("level-text");
        this.levelText.text = this.player.stats.level.toString();
        this.levelText.color = "#c4a484";
        this.levelText.fontSize = 32;
        this.levelText.fontWeight = "bold";
        this.levelText.width = "140px";
        this.levelText.height = "140px";
        this.levelText.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        this.levelText.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.levelText.left = "0px";
        this.levelText.top = "-12px";
        this.levelText.zIndex = 11;
        container.addControl(this.levelText);

        this.expText = new TextBlock("exp-text");
        this.expText.text = "0%";
        this.expText.color = "#a0a0a0"; // Світло-сірий колір, щоб не зливався з рівнем
        this.expText.fontSize = 16;
        this.expText.fontWeight = "bold";
        this.expText.width = "140px";
        this.expText.height = "140px";
        this.expText.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        this.expText.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        this.expText.left = "3px";
        this.expText.top = "22px";
        this.expText.zIndex = 11;
        container.addControl(this.expText);

        const hpElements = this.createBar(container, "hp", 15, 155, 380, 225, 305);
        this.hpMask = hpElements.mask;
        this.hpText = hpElements.text;

        const mpElements = this.createBar(container, "mp", 55, 235, 380, 310, 305);
        this.mpMask = mpElements.mask;
        this.mpText = mpElements.text;

        const stElements = this.createBar(container, "st", 95, 320, 380, 390, 310);
        this.stMask = stElements.mask;
        this.stText = stElements.text;
    }

    private createBar(
        parent: Container, name: string, topOffset: number,
        fillBlX: number, fillBlY: number, fillTrX: number, fillTrY: number
    ): { mask: Container, text: TextBlock } {

        const emptyFrame = this.cropSprite(`${name}-frame`, 155, 205, 595, 169);
        emptyFrame.left = "150px";
        emptyFrame.top = `${topOffset}px`;
        emptyFrame.zIndex = 5;
        parent.addControl(emptyFrame);

        const mask = new Container(`${name}-mask`);
        mask.width = "390px";
        mask.height = "22px";
        mask.left = "173px";
        mask.top = `${topOffset + 6}px`;
        mask.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        mask.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        mask.zIndex = 6;
        parent.addControl(mask);

        const fillImg = this.cropSprite(`${name}-fill`, fillBlX, fillBlY, fillTrX, fillTrY);
        fillImg.stretch = Image.STRETCH_FILL;
        fillImg.width = "390px";
        fillImg.height = "22px";
        mask.addControl(fillImg);

        const textBlock = new TextBlock(`${name}-text`);
        textBlock.text = "0/0";
        textBlock.color = "white";
        textBlock.fontSize = 16;
        textBlock.fontWeight = "bold";
        textBlock.outlineWidth = 3;
        textBlock.outlineColor = "black";
        textBlock.width = "390px";
        textBlock.height = "36px";
        textBlock.left = "173px";
        textBlock.top = `${topOffset}px`;
        textBlock.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        textBlock.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        textBlock.zIndex = 7;
        parent.addControl(textBlock);

        return { mask, text: textBlock };
    }

    private cropSprite(name: string, blX: number, blY: number, trX: number, trY: number): Image {
        const img = new Image(name, this.SPRITE_SHEET);
        const width = trX - blX;
        const height = blY - trY;

        img.sourceLeft = blX;
        img.sourceTop = trY;
        img.sourceWidth = width;
        img.sourceHeight = height;

        img.width = `${width}px`;
        img.height = `${height}px`;

        img.stretch = Image.STRETCH_NONE;
        img.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        img.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;

        return img;
    }

    public update() {
        const stats = this.player.stats;
        const maxWidth = 390;

        const hpPercent = Math.max(0, stats.currentHp / stats.maxHp);
        this.hpMask.width = `${maxWidth * hpPercent}px`;
        this.hpText.text = `${Math.floor(stats.currentHp)} / ${stats.maxHp}`;

        const mpPercent = Math.max(0, stats.currentMp / stats.maxMp);
        this.mpMask.width = `${maxWidth * mpPercent}px`;
        this.mpText.text = `${Math.floor(stats.currentMp)} / ${stats.maxMp}`;

        const stPercent = Math.max(0, stats.currentStamina / stats.maxStamina);
        this.stMask.width = `${maxWidth * stPercent}px`;
        this.stText.text = `${Math.floor(stats.currentStamina)} / ${stats.maxStamina}`;

        this.levelText.text = stats.level.toString();

        // НОВЕ: Рахуємо і оновлюємо відсотки до наступного рівня
        // (Якщо твої змінні в player.stats називаються інакше - підправ тут)
        const currentExp = stats.currentExp || 0;
        const maxExp = stats.maxExp || 100; // Щоб не було помилки ділення на нуль

        const expPercent = Math.floor((currentExp / maxExp) * 100);
        this.expText.text = `${expPercent}%`;

    }

    public createEnemyUI(enemyMesh: Mesh, name: string, scene: Scene) {
        // --- 1. ГОЛОВНИЙ КОНТЕЙНЕР (Смужка ХП) ---
        const container = new Container(`enemy-ui-${name}`);
        container.width = "200px";
        container.height = "60px";

        this.adt.addControl(container);
        enemyMesh.computeWorldMatrix(true);
        container.linkWithMesh(enemyMesh);

        container.linkOffsetY = -160;
        container.isVisible = false;

        const nameBlock = new TextBlock();
        nameBlock.text = name;
        nameBlock.color = "white";
        nameBlock.fontSize = 16;
        nameBlock.fontWeight = "bold";
        nameBlock.outlineWidth = 3;
        nameBlock.outlineColor = "black";
        nameBlock.height = "25px";
        nameBlock.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        container.addControl(nameBlock);

        const barWrapper = new Container();
        barWrapper.width = "150px";
        barWrapper.height = "16px";
        barWrapper.top = "25px";
        barWrapper.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        container.addControl(barWrapper);

        const frame = this.cropSprite("enemy-frame", 155, 205, 595, 169);
        frame.width = "150px";
        frame.height = "16px";
        barWrapper.addControl(frame);

        const mask = new Container("enemy-mask");
        mask.width = "134px";
        mask.height = "10px";
        mask.left = "8px";
        mask.top = "3px";
        mask.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
        mask.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
        barWrapper.addControl(mask);

        const fill = this.cropSprite("enemy-fill", 155, 380, 225, 305);
        fill.stretch = Image.STRETCH_FILL;
        fill.width = "134px";
        fill.height = "10px";
        mask.addControl(fill);

        // --- 2. ДУША З ТВОГО СПРАЙТУ ---
        const soulContainer = new Container(`enemy-lock-${name}`);
        soulContainer.width = "80px";
        soulContainer.height = "80px";
        soulContainer.isVisible = false;

        this.adt.addControl(soulContainer);
        soulContainer.linkWithMesh(enemyMesh);

        const soulImage = new Image("soul-sprite", "src/assets/ui/soulsprite.png");
        soulImage.width = "100%";
        soulImage.height = "100%";
        soulImage.stretch = Image.STRETCH_UNIFORM;
        soulContainer.addControl(soulImage);

        let soulTime = Math.random() * 100;
        const soulAnimObserver = scene.onBeforeRenderObservable.add(() => {
            if (!soulContainer.isVisible) return;
            soulTime += 0.05;
            const pulse = 1 + Math.sin(soulTime * 2.5) * 0.15;
            soulImage.scaleX = pulse;
            soulImage.scaleY = pulse;
            soulImage.alpha = 0.7 + Math.random() * 0.3;
        });

        // ===============================================
        // НОВЕ: Змінна для збереження ідентифікатора таймера
        let hideTimeout: any = null;
        // ===============================================

        return {
            updateHP: (currentHp: number, maxHp: number, isTargeted: boolean = false) => {
                // 1. Очищаємо попередній таймер при БУДЬ-ЯКОМУ оновленні (удар, захват, зняття захвату)
                if (hideTimeout) {
                    clearTimeout(hideTimeout);
                    hideTimeout = null;
                }

                const percent = Math.max(0, currentHp / maxHp);
                mask.width = `${134 * percent}px`;

                soulContainer.isVisible = isTargeted;

                // 2. Логіка відображення та таймерів
                if (currentHp <= 0) {
                    // Якщо помер - ховаємо все і назавжди
                    container.isVisible = false;
                } else if (isTargeted) {
                    // Якщо в захваті - світимо ХП-баром і НЕ запускаємо таймер
                    container.isVisible = true;
                } else if (currentHp < maxHp) {
                    // Якщо НЕ в захваті, але має урон - показуємо...
                    container.isVisible = true;
                    // ... і запускаємо таймер смертника на 5 секунд
                    hideTimeout = setTimeout(() => {
                        container.isVisible = false;
                    }, 5000);
                } else {
                    // Якщо фулл ХП і не в захваті
                    container.isVisible = false;
                }
            },
            showDamage: (damage: number) => {
                const damageText = new TextBlock();
                damageText.text = damage.toString();
                damageText.color = "yellow";
                damageText.fontSize = 24;
                damageText.fontWeight = "bold";
                damageText.outlineWidth = 4;
                damageText.outlineColor = "black";

                this.adt.addControl(damageText);
                damageText.linkWithMesh(enemyMesh);

                const randomOffsetX = (Math.random() - 0.5) * 60;
                damageText.linkOffsetX = randomOffsetX;

                let currentOffsetY = -160;
                let currentAlpha = 1.0;

                const animObserver = scene.onBeforeRenderObservable.add(() => {
                    currentOffsetY -= 1.5;
                    currentAlpha -= 0.02;

                    damageText.linkOffsetY = currentOffsetY;
                    damageText.alpha = currentAlpha;

                    if (currentAlpha <= 0) {
                        scene.onBeforeRenderObservable.remove(animObserver);
                        damageText.dispose();
                    }
                });
            },
            dispose: () => {
                // НОВЕ: Не забуваємо чистити таймер при видаленні манекена!
                if (hideTimeout) clearTimeout(hideTimeout);
                scene.onBeforeRenderObservable.remove(soulAnimObserver);
                container.dispose();
                soulContainer.dispose();
            }
        };
    }
}