import "dotenv/config";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { initGemini } from "./gemini.js";
import { createBot } from "./bot.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RUTA_MD = join(__dirname, "..", "ISABEL.md");

function cargarConocimiento() {
  const contenido = readFileSync(RUTA_MD, "utf-8");
  initGemini(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_MODEL,
    contenido
  );
  console.log("Base de conocimiento cargada desde ISABEL.md");
}

cargarConocimiento();

const bot = createBot(process.env.BOT_TOKEN, cargarConocimiento);
bot.launch();
console.log("Bot de Telegram iniciado");

process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
