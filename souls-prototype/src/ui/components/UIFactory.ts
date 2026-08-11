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

    // Створення кам'яної кнопки (для звичайних списків)
    public static createStoneButton(text: string, onClick: () => void, width: string = "300px", height: string = "65px"): GUI.Container {
        const container = new GUI.Container();
        container.width = width;
        container.height = height;
        container.isPointerBlocker = true; // Щоб клік не пробивав на 3D сцену
        container.paddingBottom = "10px"; // Відступ між кнопками

        // Фонове зображення (вирізаємо зі спрайтшита)
        const bgImage = new GUI.Image("btnBg", this.SPRITESHEET_URL);

        // Координати кнопки на spritesheet.jpg
        bgImage.sourceLeft = 0;
        bgImage.sourceTop = 0;
        bgImage.sourceWidth = 200;
        bgImage.sourceHeight = 50;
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

    // НОВИЙ МЕТОД: Створення квадратної іконки-слота для горизонтального меню
    public static createIconItem(text: string, onClick: () => void, onEnter: () => void, onOut: () => void): GUI.Rectangle {
        const container = new GUI.Rectangle();
        container.width = "70px";
        container.height = "70px";
        container.thickness = 2;
        container.color = "#4a4a4a"; // Сіра рамка за замовчуванням
        container.background = "rgba(20, 20, 20, 0.8)";
        container.isPointerBlocker = true;

        // Поки немає спрайтів для іконок, юзаємо текст/символи.
        // Згодом замінимо на GUI.Image зі spritesheet.jpg
        const label = this.createText(text, 30, "#e0e0e0");
        container.addControl(label);

        // Анімації наведення (Hover) - Підсвічує слот і оновлює текст
        container.onPointerEnterObservable.add(() => {
            container.color = "#d4af37"; // Золота рамка при наведенні
            container.background = "rgba(50, 50, 50, 0.9)";
            onEnter(); // Викликаємо зміну тексту опису
        });

        container.onPointerOutObservable.add(() => {
            container.color = "#4a4a4a"; // Повертаємо сіру рамку
            container.background = "rgba(20, 20, 20, 0.8)";
            onOut(); // Повертаємо стандартний текст
        });

        container.onPointerClickObservable.add(onClick);

        return container;
    }
    public static createImageIconItem(imageUrl: string, onClick: () => void, onEnter: () => void, onOut: () => void): GUI.Rectangle {
        const container = new GUI.Rectangle();
        container.width = "70px";
        container.height = "70px";
        container.thickness = 2;
        container.color = "#4a4a4a"; // Сіра рамка за замовчуванням
        container.background = "rgba(20, 20, 20, 0.8)";
        container.isPointerBlocker = true;

        // Додаємо картинку замість тексту
        const iconImage = new GUI.Image("icon", imageUrl);
        iconImage.width = "100%";  // Зменшуємо до 80%, щоб картинка не прилипала до рамок
        iconImage.height = "100%";
        iconImage.stretch = GUI.Image.STRETCH_UNIFORM; // Зберігає пропорції
        container.addControl(iconImage);

        // Анімації наведення (Hover)
        container.onPointerEnterObservable.add(() => {
            container.color = "#d4af37"; // Золота рамка при наведенні
            container.background = "rgba(50, 50, 50, 0.9)";
            onEnter();
        });

        container.onPointerOutObservable.add(() => {
            container.color = "#4a4a4a"; // Повертаємо сіру рамку
            container.background = "rgba(20, 20, 20, 0.8)";
            onOut();
        });

        container.onPointerClickObservable.add(onClick);

        return container;
    }
}