import { Pinecone } from "@pinecone-database/pinecone";

let pineconeClient: Pinecone | null = null;

export function getPineconeClient(): Pinecone {
  if (!pineconeClient) {
    const apiKey = process.env.PINECONE_API_KEY;

    if (!apiKey) {
      throw new Error("PINECONE_API_KEY is not set");
    }

    pineconeClient = new Pinecone({ apiKey });
  }

  return pineconeClient;
}

export function getPineconeIndex(indexName?: string) {
  const client = getPineconeClient();
  const index = indexName || process.env.PINECONE_INDEX;

  if (!index) {
    throw new Error("PINECONE_INDEX is not set");
  }

  return client.index(index);
}
