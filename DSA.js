
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import fs from "node:fs/promises";
import readline from "node:readline/promises";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

async function main() {

  // Step 1: Read previous conversation
  let history = [];

  try {
    const data = await fs.readFile("chat_history.json", "utf-8");
    history = JSON.parse(data);
    console.log("Previous conversation loaded!");
  } catch (error) {
    if (error.code === "ENOENT") {
      console.log("No previous conversation found. Starting fresh!");
    } else {
      throw error;
    }
  }

  // Step 2: Create readline interface
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {

    while (true) {

      // Step 3: Get user input
      const userMessage = await rl.question("You: ");

      if (userMessage.trim().toLowerCase() === "exit") {
        console.log("Chat ended. Goodbye!");
        break;
      }

      // Reset conversation
  if (userMessage.trim().toLowerCase() === "reset") {

      history = [];

      await fs.writeFile(
          "chat_history.json",
          JSON.stringify(history, null, 2)
      );

      console.log("Chat history cleared successfully!");

      continue;
  }

      if (!userMessage.trim()) {
        continue;
      }

      // Step 4: Add user message to history
      history.push({
        type: "user_input",
        content: [
          {
            type: "text",
            text: userMessage
          }
        ]
      });

      try {

        // Step 5: Send conversation history to Gemini
        const interaction = await ai.interactions.create({
          model: "gemini-3.5-flash",
          store: false,
          input: history
        });

        // Step 6: Extract Gemini's response
        const geminiResponse = interaction.steps
          .at(-1).content
          .find(item => item.type === "text")?.text;

        if (!geminiResponse) {
          throw new Error("Gemini returned an empty response.");
        }

        console.log("Gemini:", geminiResponse);

        // Step 7: Add Gemini response to history
        history.push(...interaction.steps);

        // Step 8: Save updated conversation
        const jsonData = JSON.stringify(history, null, 2);

        await fs.writeFile("chat_history.json", jsonData);

        console.log("Conversation saved successfully!");

      } catch (error) {
        console.error("Gemini API Error:", error.message);

        // Remove the unanswered user message
        history.pop();
      }
    }

  } finally {
    rl.close();
  }
}

main().catch(console.error);
