import { OpenAI } from "openai";
import { Pinecone } from "@pinecone-database/pinecone";
import { OPENAI_API_KEY,PINECONE_API_KEY,PINECONE_INDEX_NAME } from "../config/index.js";
import { embedText } from "./vector-store.js";

const openai = new OpenAI({ apiKey: OPENAI_API_KEY! });
const pinecone = new Pinecone({ apiKey: PINECONE_API_KEY! });
const index = pinecone.Index(PINECONE_INDEX_NAME!);

async function getRelevantChunks(query: string): Promise<string[]> {

  const queryEmbedding = await embedText(query)

 const results = await index.query({
  vector: queryEmbedding,
  topK: 5,
  includeMetadata: true,
});


 return results.matches?.map((match) => String(match.metadata?.text ?? "")) || [];

}

export async function generateAnswer(query: string): Promise<string> {
  const chunks = await getRelevantChunks(query);
  const context = chunks.join("\n");

  const prompt = `You are a helpful university assistant. Use ONLY the following context to answer the user's question:\n\n${context}\n\nQuestion: ${query}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [
      { role: "system", content: "You are a university chatbot." },
      { role: "user", content: prompt },
    ],
  });

  return completion.choices[0].message.content ?? "";

}