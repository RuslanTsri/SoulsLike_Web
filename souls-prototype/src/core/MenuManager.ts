// src/core/MenuManager.ts
import * as GUI from "@babylonjs/gui";
import { UIFactory } from "../ui/components/UIFactory";

export class MenuManager {
    private advancedTexture: GUI.AdvancedDynamicTexture;
    private currentPanel: GUI.Container | null = null;

    constructor() {
        this.advancedTexture = GUI.AdvancedDynamicTexture.CreateFullscreenUI("MainMenuUI");
    }

    public showIntro(onComplete: () => void) {
        const text = new GUI.TextBlock("title", "VOIDBORN: ASCENDANCE");
        text.fontSize = 80;
        text.color = "white";
        text.alpha = 0;
        text.fontFamily = "Georgia, serif";
      //  text.letterSpacing = "10px";
        this.advancedTexture.addControl(text);

        let alpha = 0;
        let fadingIn = true;

        // Проста анімація появи та зникнення
        const anim = setInterval(() => {
            if (fadingIn) {
                alpha += 0.02;
                if (alpha >= 1) {
                    fadingIn = false;
                    setTimeout(() => {}, 1500); // Тримаємо текст 1.5 секунди
                }
            } else {
                alpha -= 0.02;
                if (alpha <= 0) {
                    clearInterval(anim);
                    text.dispose();
                    onComplete();
                }
            }
            text.alpha = alpha;
        }, 50);
    }

    public showMainMenu(onStart: () => void) {
        // Запобігає наложенню тексту та кнопок
        if (this.currentPanel) this.currentPanel.dispose();

        const panel = new GUI.StackPanel();
        panel.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_CENTER;

        // Зберігаємо посилання на поточну панель, щоб потім мати змогу її видалити
        this.currentPanel = panel;

        panel.addControl(UIFactory.createText("VOIDBORN", 80));

        panel.addControl(UIFactory.createStoneButton("Почати гру", () => {
            this.hide();
            onStart();
        }));

        panel.addControl(UIFactory.createStoneButton("Налаштування", () => {
            this.showSettings(onStart);
        }));

        panel.addControl(UIFactory.createStoneButton("Вихід", () => window.close()));

        // Використовуємо advancedTexture замість adt
        this.advancedTexture.addControl(panel);
    }

    private showSettings(onStart: () => void) {
        if (this.currentPanel) this.currentPanel.dispose();

        const panel = new GUI.StackPanel();
        panel.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_CENTER;
        this.currentPanel = panel;

        const title = new GUI.TextBlock("settingsTitle", "НАЛАШТУВАННЯ");
        title.height = "100px";
        title.fontSize = 40;
        title.color = "white";
        panel.addControl(title);

        const placeholder = new GUI.TextBlock("placeholder", "Графіка: Ультра\nЗвук: 100%");
        placeholder.height = "100px";
        placeholder.color = "gray";
        panel.addControl(placeholder);

        panel.addControl(this.createButton("Назад", () => {
            this.showMainMenu(onStart);
        }));

        this.advancedTexture.addControl(panel);
    }

    public hide() {
        if (this.currentPanel) this.currentPanel.dispose();
        this.advancedTexture.dispose();
    }

    private createButton(text: string, onClick: () => void): GUI.Button {
        const btn = GUI.Button.CreateSimpleButton("btn_" + text, text);
        btn.width = "250px";
        btn.height = "50px";
        btn.color = "white";
        btn.background = "transparent";
        btn.thickness = 0;
        btn.fontFamily = "Georgia, serif";
        btn.fontSize = 24;
        btn.paddingTop = "10px";

        btn.onPointerEnterObservable.add(() => btn.color = "#8b0000");
        btn.onPointerOutObservable.add(() => btn.color = "white");
        btn.onPointerClickObservable.add(onClick);

        return btn;
    }
}