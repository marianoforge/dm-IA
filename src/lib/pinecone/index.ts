export { getPineconeClient, getPineconeIndex } from "./client";
export {
  generateEmbedding,
  generateEmbeddings,
  EMBEDDING_MODEL,
  EMBEDDING_DIMENSIONS,
} from "./embeddings";
export { searchRules, upsertVectors, deleteVectors } from "./operations";
export type {
  VectorMetadata,
  SearchResult,
  UpsertRecord,
  Namespace,
} from "./types";
export { NAMESPACES } from "./types";
