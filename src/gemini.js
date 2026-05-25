import { GoogleGenerativeAI } from "@google/generative-ai";

let model;

export function initGemini(apiKey, modelName, systemInstruction) {
  const genAI = new GoogleGenerativeAI(apiKey);

  const functionDeclarations = [
    {
      name: "getRepairByOrder",
      description:
        "Busca una orden de reparación por su número de orden y devuelve el estado actual, equipo, técnico y taller",
      parameters: {
        type: "object",
        properties: {
          orderNumber: {
            type: "string",
            description:
              "Número de orden de reparación (ej: ORD-123 o solo 123)",
          },
        },
        required: ["orderNumber"],
      },
    },
  ];

  model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction,
    tools: [{ functionDeclarations }],
  });
}

export async function askGemini(userMessage, history, consultarSupabase) {
  const chat = model.startChat({ history });

  let result = await chat.sendMessage(userMessage);
  let response = result.response;

  let functionCalls = response.functionCalls();
  while (functionCalls && functionCalls.length > 0) {
    const respuestas = [];

    for (const fc of functionCalls) {
      if (fc.name === "getRepairByOrder") {
        const datos = await consultarSupabase(fc.args);
        respuestas.push({
          functionResponse: {
            name: fc.name,
            response: datos,
          },
        });
      }
    }

    const resultado2 = await chat.sendMessage(respuestas);
    response = resultado2.response;
    functionCalls = response.functionCalls();
  }

  return response.text();
}
