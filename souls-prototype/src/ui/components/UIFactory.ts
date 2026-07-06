// src/ui/components/UIFactory.ts
import * as GUI from "@babylonjs/gui";

export class UIFactory {
    // Вкажи правильний шлях до твого нового спрайтшита
    private static SPRITESHEET_URL = "/src/assets/ui/spritesheet.jpg";

    // Створення готичного тексту
    public static createText(text: string, size: number = 24, color: string = "#d4af37"): GUI.TextBlock {
        const tb = new GUI.TextBlock();
        tb.text = text;
        tb.color = color;
        tb.fontSize = size;
        tb.fontFamily = "Georgia, serif"; // Готичний/класичний стиль
        tb.fontWeight = "bold";
        tb.resizeToFit = true;
        return tb;
    }

    // Створення кам'яної кнопки
    public static createStoneButton(text: string, onClick: () => void, width: string = "300px", height: string = "65px"): GUI.Container {
        const container = new GUI.Container();
        container.width = width;
        container.height = height;
        container.isPointerBlocker = true; // Щоб клік не пробивав на 3D сцену
        container.paddingBottom = "10px"; // Відступ між кнопками

        // Фонове зображення (вирізаємо зі спрайтшита)
        const bgImage = new GUI.Image("btnBg", this.SPRITESHEET_URL);

        // ⚠️ ВАЖЛИВО: Заміни ці координати на ті, де знаходиться твій "кам'яний брусок" у файлі spritesheet.jpg
        bgImage.sourceLeft = 0;   // X координата початку кнопки на картинці
        bgImage.sourceTop = 0;    // Y координата початку кнопки
        bgImage.sourceWidth = 200; // Ширина кнопки на картинці
        bgImage.sourceHeight = 50; // Висота кнопки на картинці
        bgImage.stretch = GUI.Image.STRETCH_FILL;

        container.addControl(bgImage);

        // Додаємо текст поверх каменю
        const btnText = this.createText(text, 22, "#e0e0e0");
        container.addControl(btnText);

        // Анімації наведення (Hover)
        container.onPointerEnterObservable.add(() => {
            btnText.color = "#ffffff";
            btnText.fontSize = 24;
            bgImage.alpha = 0.8; // Легке підсвічування
        });

        container.onPointerOutObservable.add(() => {
            btnText.color = "#e0e0e0";
            btnText.fontSize = 22;
            bgImage.alpha = 1.0;
        });

        container.onPointerClickObservable.add(onClick);

        return container;
    }

    // Темна підложка для таблиць/списків (напівпрозорий фон)
    public static createPanel(width: string = "100%", height: string = "100%"): GUI.Rectangle {
        const rect = new GUI.Rectangle();
        rect.width = width;
        rect.height = height;
        rect.thickness = 2;
        rect.color = "#4a4a4a"; // Колір рамки
        rect.background = "rgba(10, 10, 10, 0.85)"; // Темний напівпрозорий фон
        return rect;
    }
}