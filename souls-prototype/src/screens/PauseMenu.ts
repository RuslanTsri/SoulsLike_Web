// src/screens/PauseMenu.ts
import * as GUI from "@babylonjs/gui";
import { UIFactory } from "../ui/components/UIFactory"; // Перевір, чи вірний шлях до фабрики

// ==========================================
// ІМПОРТ КАРТИНОК ІЗ src/assets/ui/
// ==========================================
// Виходимо з папки screens (../), заходимо в assets/ui/ і беремо файли
import iconResume from "../assets/ui/resume_icon.png"; // Заміни назву файлу на свою
import iconInventory from "../assets/ui/inventory_icon_nbg.png"; // Твій крутий рюкзак
import iconStats from "../assets/ui/stats.png";   // Заміни назву файлу на свою
import iconExit from "../assets/ui/left_to_mm_ngb.png";     // Заміни назву файлу на свою


export class PauseMenu {
    private adt: GUI.AdvancedDynamicTexture;
    private overlay: GUI.Rectangle | null = null;

    constructor(adt: GUI.AdvancedDynamicTexture) {
        this.adt = adt;
    }

    public show(onResume: () => void, onInventory: () => void, onStats: () => void, onExit: () => void) {
        this.hide();

        // Легке затемнення всього екрану
        this.overlay = new GUI.Rectangle("pauseOverlay");
        this.overlay.width = "100%";
        this.overlay.height = "100%";
        this.overlay.thickness = 0;
        this.overlay.background = "rgba(0, 0, 0, 0.4)";
        this.overlay.zIndex = 100;

        // ГОЛОВНА ПАНЕЛЬ (рамка по центру зверху)
        const menuPanel = UIFactory.createPanel("440px", "160px");
        menuPanel.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
        menuPanel.top = "50px";
        this.overlay.addControl(menuPanel);

        // Текст опису (динамічно змінюється)
        const descText = UIFactory.createText("Системне меню", 20, "#d4af37");
        descText.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
        descText.top = "20px";
        menuPanel.addControl(descText);

        // Декоративна лінія
        const line = new GUI.Rectangle();
        line.width = "80%";
        line.height = "2px";
        line.background = "#d4af37";
        line.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
        line.top = "60px";
        line.thickness = 0;
        line.alpha = 0.3;
        menuPanel.addControl(line);

        // Горизонтальний список для іконок
        const iconStack = new GUI.StackPanel();
        iconStack.isVertical = false;
        iconStack.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_BOTTOM;
        iconStack.horizontalAlignment = GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
        iconStack.top = "35px";
        menuPanel.addControl(iconStack);

        // Допоміжна функція
        const addSpacedIcon = (imageUrl: string, description: string, onClick: () => void) => {
            const icon = UIFactory.createImageIconItem(
                imageUrl,
                onClick,
                () => { descText.text = description; },
                () => { descText.text = "Системне меню"; }
            );

            // Відступи між слотами
            const marginContainer = new GUI.Container();
            marginContainer.width = "90px";
            marginContainer.height = "70px";
            marginContainer.addControl(icon);

            iconStack.addControl(marginContainer);
        };

        // ТЕПЕР МИ ПЕРЕДАЄМО ЗМІННІ З ІМПОРТІВ, А НЕ РЯДКИ
        addSpacedIcon(iconResume, "Відновити гру", onResume);
        addSpacedIcon(iconInventory, "Інвентар", onInventory);
        addSpacedIcon(iconStats, "Характеристики", onStats);
        addSpacedIcon(iconExit, "Вихід в головне меню", onExit);

        this.adt.addControl(this.overlay);
    }

    public hide() {
        if (this.overlay) {
            this.overlay.dispose();
            this.overlay = null;
        }
    }
}