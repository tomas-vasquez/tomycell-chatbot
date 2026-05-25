import { Telegraf } from "telegraf";
import { getHistory, addMessage, clearHistory } from "./sessions.js";
import { askGemini } from "./gemini.js";
import { getRepairByOrder } from "./supabase.js";

export function createBot(token, onReload) {
  const bot = new Telegraf(token);

  bot.start((ctx) => {
    ctx.reply(
      "¡Hola! Soy el asistente virtual de TomyCell. 🙋‍♂️\n\n" +
        "Puedo ayudarte con información sobre nuestros servicios de reparación, " +
        "presupuestos, garantía, horarios y más.\n\n" +
        "También podés consultar el **estado de tu orden de reparación** " +
        "solo decime el número de orden.\n\n" +
        "Comandos:\n" +
        "/reset - Reiniciar la conversación\n" +
        "/reload - Recargar la base de conocimiento"
    );
  });

  bot.command("reset", (ctx) => {
    clearHistory(ctx.chat.id);
    ctx.reply("Conversación reiniciada. ¿En qué puedo ayudarte?");
  });

  bot.command("reload", async (ctx) => {
    await onReload();
    ctx.reply("Base de conocimiento recargada.");
  });

  bot.on("text", async (ctx) => {
    try {
      const chatId = ctx.chat.id;
      const userMessage = ctx.message.text;
      const history = getHistory(chatId);

      addMessage(chatId, "user", userMessage);

      const response = await askGemini(userMessage, history, (args) =>
        getRepairByOrder(args)
      );

      addMessage(chatId, "model", response);
      await ctx.reply(response);
    } catch (error) {
      console.error("Error al procesar mensaje:", error);
      ctx.reply(
        "Ups, algo salió mal 😅. Esperá un momento y volvé a intentar."
      );
    }
  });

  return bot;
}
