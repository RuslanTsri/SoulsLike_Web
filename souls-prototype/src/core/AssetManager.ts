import { Scene, SceneLoader, AssetContainer, Mesh, AnimationGroup, Skeleton, Node } from "@babylonjs/core";
import "@babylonjs/loaders";

export interface InstantiatedModel {
    rootMesh: Mesh;
    animationGroups: AnimationGroup[];
    skeletons: Skeleton[];
}

export class AssetManager {
    private static scene: Scene;
    private static containers: Record<string, AssetContainer> = {};
    private static globalAnimations: Record<string, AnimationGroup> = {};

    public static init(scene: Scene): void {
        this.scene = scene;
    }

    public static async loadAsset(key: string, folder: string, fileName: string): Promise<void> {
        console.log(`⏳ Завантаження ассету [${key}] з файлу ${fileName}...`);

        const container = await SceneLoader.LoadAssetContainerAsync(folder, fileName, this.scene);
        this.containers[key] = container;

        // Збираємо імена анімацій саме з цього файлу для логування
        const loadedAnimNames: string[] = [];

        container.animationGroups.forEach(anim => {
            this.globalAnimations[anim.name] = anim;
            loadedAnimNames.push(anim.name);
        });

        // КРАСИВИЙ ВИВІД У КОНСОЛЬ
        console.log(`✅ Ассет [${key}] збережено!`);
        console.log(`🎬 Анімації з [${key}] (${loadedAnimNames.length} шт.):`, loadedAnimNames);
    }

    public static instantiateModel(key: string): InstantiatedModel | null {
        if (!this.containers[key]) {
            console.error(`❌ Ассет [${key}] не знайдено!`);
            return null;
        }

        const instance = this.containers[key].instantiateModelsToScene((name) => name, true);
        const rootMesh = instance.rootNodes[0] as Mesh;

        const nodeMap = new Map<string, Node>();
        nodeMap.set(rootMesh.name, rootMesh);

        rootMesh.getDescendants(false).forEach(node => {
            nodeMap.set(node.name, node);
        });

        const finalAnimations: AnimationGroup[] = [];

        for (const animName in this.globalAnimations) {
            const originalAnim = this.globalAnimations[animName];

            const clonedAnim = originalAnim.clone(animName + "_clone", (oldTarget: any) => {
                if (oldTarget && oldTarget.name) {
                    const newTarget = nodeMap.get(oldTarget.name);
                    return newTarget || oldTarget;
                }
                return oldTarget;
            });

            if (clonedAnim) {
                clonedAnim.stop();
                finalAnimations.push(clonedAnim);
            }
        }

        console.log(`🧬 Модель [${key}] успішно створено та прикріплено ${finalAnimations.length} анімацій (базові + бойові)!`);

        return {
            rootMesh: rootMesh,
            animationGroups: finalAnimations,
            skeletons: instance.skeletons
        };
    }
}