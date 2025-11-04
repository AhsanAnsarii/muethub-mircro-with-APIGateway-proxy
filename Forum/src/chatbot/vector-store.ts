import { OpenAI } from "openai"
import { Pinecone } from "@pinecone-database/pinecone";
import { OPENAI_API_KEY, PINECONE_API_KEY, PINECONE_INDEX_NAME } from "../config/index.js";

const openai = new OpenAI({ apiKey: OPENAI_API_KEY })
const pinecone = new Pinecone({ apiKey: PINECONE_API_KEY as string });
const index = pinecone.Index(PINECONE_INDEX_NAME as string);

export async function embedText(text: string): Promise<number[]> {
    const result = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text,
    });
    return result.data[0].embedding;
}

export async function upsertVector(vectorId: string, vector: number[], content: string) {
  await index.upsert([
    { id: vectorId, values: vector, metadata: { text: content } },
  ]);
}

export async function deleteVector(id: string) {
  await index.deleteMany([id]);
}

export async function queryVectors(queryEmbedding: number[], topK = 5) {
  const result = await index.query({
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
  });

  return result.matches?.map((match) => String(match.metadata?.text ?? "")) || [];
}
