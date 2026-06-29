import "./style.css";
import { Game } from "./core/Game"; // Зверни увагу на оновлений шлях імпорту

const canvas = document.querySelector<HTMLCanvasElement>("#app")!;
canvas.style.width = "100%";
canvas.style.height = "100%";

new Game(canvas);