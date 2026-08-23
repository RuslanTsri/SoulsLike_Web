// src/screens/CharacterSelectScreen.ts
import { Scene, MeshBuilder, Vector3, Vector4,  Mesh, AnimationGroup } from "@babylonjs/core";
import * as GUI from "@babylonjs/gui";
import { AssetManager } from "../core/AssetManager";
import { CharacterStats, CharacterClass } from "../entities/base/CharacterStats";
import { Warrior } from "../entities/classes/Warrior";
import { Rogue } from "../entities/classes/Rogue";
import { Mage } from "../entities/classes/Mage";
import { UIFactory } from "../ui/components/UIFactory"; // Наша нова фабрика
import { MaterialFactory } from "../core/MaterialFactory";
import { SaveManager } from "../core/SaveManager";

export class CharacterSelectScreen {
    private scene: Scene;
    private adt: GUI.AdvancedDynamicTexture;
    private characters: CharacterStats[] = [];
    private selectedIndex = 0;
    private onPlay: (selectedChar: CharacterStats) => void;

    private currentModel: Mesh | null = null;
    private animGroups: AnimationGroup[] = [];
    private rootContainer: GUI.Container | null = null;
    // ЗСУВ 3D СЦЕНИ (Щоб модель була справа)
    private readonly MODEL_OFFSET_X = -2;

    constructor(scene: Scene, onPlay: (selectedChar: CharacterStats) => void) {
        this.scene = scene;
        this.onPlay = onPlay;
        this.adt = GUI.AdvancedDynamicTexture.CreateFullscreenUI("CharSelectUI");
    }

    public async init(characters: CharacterStats[]) {
        this.characters = characters;

        // Очищаємо сцену від старих об'єктів
        this.scene.meshes.forEach(m => {
            if (m.name !== "skybox") m.dispose();
        });

        // ==========================================
        // НАЛАШТОВУЄМО ТЕКСТУРУ ДЛЯ КОЖНОЇ СТОРОНИ
        // ==========================================
        const faceUV = new Array(3);
        faceUV[0] = new Vector4(0, 0, 1, 1); // Низ (ціла текстура)
        // БОКИ: Повторюємо текстуру 8 разів по колу і беремо лише верхню половину (0.5), щоб не плющило
        faceUV[1] = new Vector4(0, 0, 8, 0.5);
        faceUV[2] = new Vector4(0, 0, 1, 1); // Верх (ціла текстура)

        // Створюємо подіум із застосуванням faceUV
        const podium = MeshBuilder.CreateCylinder("podium", {
            height: 0.2,
            diameter: 2,
            faceUV: faceUV // <-- Застосовуємо розгортку
        }, this.scene);

        podium.position = new Vector3(this.MODEL_OFFSET_X, -1.2, 0);
        podium.rotation = new Vector3(0, 0 , -0.1);

        // Накладаємо саму картинку бетону
        MaterialFactory.applyConcreteTexture(podium, "/textures/concrete.jpg", this.scene);

        this.showMainLayout();
    }

    // Головна структура: Сітка (Ліва панель і порожня права)
    private showMainLayout() {
        // 1. ЖОРСТКЕ ОЧИЩЕННЯ: Знищуємо попередній контейнер з усіма нутрощами
        if (this.rootContainer) {
            this.rootContainer.dispose();
        }

        // 2. СТВОРЮЄМО НОВИЙ КОРІНЬ ЕКРАНУ
        const grid = new GUI.Grid();
        grid.addColumnDefinition(0.40); // Трохи розширив ліву панель (40%)
        grid.addColumnDefinition(0.60); // 60% для 3D моделі

        this.rootContainer = grid; // Зберігаємо посилання для майбутнього очищення
        this.adt.addControl(grid); // Додаємо на екран ТІЛЬКИ цей корінь

        // Панель-підложка для лівої частини
        const leftPanelBg = UIFactory.createPanel("100%", "100%");
        grid.addControl(leftPanelBg, 0, 0); // Додаємо в нульову колонку

        // Внутрішній контейнер для списку
        const listContainer = new GUI.StackPanel();
        listContainer.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_TOP;
        listContainer.paddingTop = "40px";
        leftPanelBg.addControl(listContainer);

        const title = UIFactory.createText("ОБЕРІТЬ ДУШУ", 36);
        title.paddingBottom = "30px";
        listContainer.addControl(title);

        // Рендеримо список персонажів
        this.characters.forEach((char, index) => {
            const btnText = `${char.name} \n[ ${char.charClass} | Ур. ${char.level} ]`;
            const charBtn = UIFactory.createStoneButton(btnText, () => {
                this.selectedIndex = index;
                this.loadCharacterModel(char);
                this.showMainLayout(); // Тепер це безпечно, старий UI знищиться
            }, "85%", "80px"); // Трохи зменшив ширину, щоб не впиралось у краї

            // Виділення обраного персонажа (колір тексту)
            if (index === this.selectedIndex) {
                // Можна змінити колір тексту кнопки, якщо потрібно
            }

            listContainer.addControl(charBtn);
        });

        // Кнопка створення
        if (this.characters.length < 5) {
            const createBtn = UIFactory.createStoneButton("+ СТВОРИТИ НОВОГО", () => {
                this.showCreationUI();
            }, "85%", "60px");
            createBtn.paddingTop = "20px";
            listContainer.addControl(createBtn);
        }

        // Кнопка "УВІЙТИ В СВІТ"
        if (this.characters.length > 0) {
            const playBtn = UIFactory.createStoneButton("УВІЙТИ В СВІТ", () => {
                this.cleanup();
                this.onPlay(this.characters[this.selectedIndex]);
            }, "85%", "70px");
            playBtn.verticalAlignment = GUI.Control.VERTICAL_ALIGNMENT_BOTTOM;
            playBtn.top = "-40px";
            leftPanelBg.addControl(playBtn);

            if (!this.currentModel) {
                this.loadCharacterModel(this.characters[this.selectedIndex]);
            }
        }
    }

    private showCreationUI() {
        // ЖОРСТКЕ ОЧИЩЕННЯ
        if (this.rootContainer) {
            this.rootContainer.dispose();
        }

        if (this.currentModel) this.currentModel.dispose();

        const panel = UIFactory.createPanel("600px", "500px");

        this.rootContainer = panel; // Зберігаємо як новий корінь
        this.adt.addControl(panel);

        const stack = new GUI.StackPanel();
        panel.addControl(stack);

        stack.addControl(UIFactory.createText("НОВА ДУША", 40));

        // Поле вводу
        const input = new GUI.InputText("nameInput");
        input.width = "400px"; input.height = "50px";
        input.color = "white"; input.background = "#222";
        input.focusedBackground = "#333";
        input.placeholderText = "Введіть ім'я...";
        input.paddingTop = "20px"; input.paddingBottom = "20px";
        stack.addControl(input);

        let selectedClass: CharacterClass = CharacterClass.Warrior;

        // Кнопки класів
        const classStack = new GUI.StackPanel();
        classStack.isVertical = false;
        classStack.height = "80px";

        classStack.addControl(UIFactory.createStoneButton("Warrior", () => selectedClass = CharacterClass.Warrior, "130px", "50px"));
        classStack.addControl(UIFactory.createStoneButton("Rogue", () => selectedClass = CharacterClass.Rogue, "130px", "50px"));
        classStack.addControl(UIFactory.createStoneButton("Mage", () => selectedClass = CharacterClass.Mage, "130px", "50px"));
        stack.addControl(classStack);

        stack.addControl(UIFactory.createStoneButton("ПІДТВЕРДИТИ", () => {
            const name = input.text.trim() || "Невідомий";
            let newChar: CharacterStats;
            if (selectedClass === CharacterClass.Warrior) newChar = new Warrior(name);
            else if (selectedClass === CharacterClass.Rogue) newChar = new Rogue(name);
            else newChar = new Mage(name);

            this.characters.push(newChar);
            this.selectedIndex = this.characters.length - 1;
            SaveManager.saveCharacters(this.characters);
            this.showMainLayout();
        }, "300px", "60px"));

        stack.addControl(UIFactory.createStoneButton("СКАСУВАТИ", () => {
            this.showMainLayout();
        }, "300px", "60px"));
    }

    private loadCharacterModel(char: CharacterStats) {
        if (this.currentModel) {
            this.currentModel.dispose();
            this.animGroups.forEach(ag => ag.dispose());
        }

        const modelData = AssetManager.instantiateModel(char.modelUrl);
        if (modelData) {
            this.currentModel = modelData.rootMesh;
            // ЗСУВАЄМО МОДЕЛЬ НА ТІ Ж КООРДИНАТИ, ЩО Й ПОДІУМ
            this.currentModel.position = new Vector3(this.MODEL_OFFSET_X, -1, 0);
            this.currentModel.rotation = new Vector3(0, Math.PI, 0);

            this.animGroups = modelData.animationGroups;
            const idleAnim = this.animGroups.find(ag => ag.name.toLowerCase().includes("idle"));
            if (idleAnim) idleAnim.play(true);
        }
    }

    private cleanup() {
        this.adt.dispose();
        if (this.currentModel) this.currentModel.dispose();
        const podium = this.scene.getMeshByName("podium");
        if (podium) podium.dispose();
    }
}