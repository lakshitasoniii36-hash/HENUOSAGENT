import { supabase } from './supabase';
import { generateEmbedding } from './ai';

export async function storeDocumentChunks(
  documentId: string,
  chunks: string[],
  metadata?: Record<string, any>
): Promise<void> {
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = await generateEmbedding(chunk);

    // PostgreSQL vector type expects array format
    const { error } = await supabase
      .from('document_chunks')
      .insert({
        document_id: documentId,
        chunk_index: i,
        content: chunk,
        embedding: `[${embedding.join(',')}]`,
        metadata: metadata || {},
      });

    if (error) {
      console.error('Error storing chunk:', error);
      throw error;
    }
  }
}

function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) {
    throw new Error('Vectors must have the same length');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function searchSimilarChunks(
  query: string,
  limit: number = 5,
  sessionId?: string
): Promise<Array<{ content: string; documentId: string; metadata: any }>> {
  const queryEmbedding = await generateEmbedding(query);

  // Get document IDs for this session if provided
  let documentIds: string[] | null = null;
  if (sessionId) {
    const { data: documents } = await supabase
      .from('uploaded_documents')
      .select('id')
      .eq('session_id', sessionId);

    if (documents && documents.length > 0) {
      documentIds = documents.map(d => d.id);
    } else {
      // No documents for this session
      return [];
    }
  }

  // Try to use RPC function first (if available in Supabase)
  try {
    const { data: rpcResults, error: rpcError } = await supabase.rpc('match_document_chunks', {
      query_embedding: `[${queryEmbedding.join(',')}]`,
      match_threshold: 0.5,
      match_count: limit * 2, // Get more to filter by session
    });

    if (!rpcError && rpcResults) {
      let results = rpcResults as Array<{ content: string; document_id: string; metadata: any; similarity: number }>;

      // Filter by session documents if needed
      if (documentIds) {
        results = results.filter(r => documentIds!.includes(r.document_id));
      }

      return results
        .slice(0, limit)
        .map(r => ({
          content: r.content,
          documentId: r.document_id,
          metadata: r.metadata || {},
        }));
    }
  } catch (error) {
    // RPC function might not exist, fall back to manual calculation
    console.log('RPC function not available, using manual similarity calculation');
  }

  // Fallback: Manual cosine similarity calculation
  let queryBuilder = supabase
    .from('document_chunks')
    .select('id, content, document_id, metadata, embedding');

  if (documentIds) {
    queryBuilder = queryBuilder.in('document_id', documentIds);
  }

  const { data: allChunks, error } = await queryBuilder;

  if (error || !allChunks || allChunks.length === 0) {
    return [];
  }

  // Calculate cosine similarity with actual embeddings
  const results = allChunks
    .map((chunk) => {
      try {
        // Parse embedding from string format
        let chunkEmbedding: number[] = [];
        if (typeof chunk.embedding === 'string') {
          // Remove brackets and split
          const embeddingStr = chunk.embedding.replace(/[\[\]]/g, '');
          chunkEmbedding = embeddingStr.split(',').map(Number);
        } else if (Array.isArray(chunk.embedding)) {
          chunkEmbedding = chunk.embedding;
        }

        if (chunkEmbedding.length === 0 || chunkEmbedding.length !== queryEmbedding.length) {
          // Fallback to text similarity if embedding is invalid
          return {
            content: chunk.content,
            documentId: chunk.document_id,
            metadata: chunk.metadata || {},
            similarity: calculateTextSimilarity(query, chunk.content),
          };
        }

        const similarity = cosineSimilarity(queryEmbedding, chunkEmbedding);
        return {
          content: chunk.content,
          documentId: chunk.document_id,
          metadata: chunk.metadata || {},
          similarity,
        };
      } catch (error) {
        // Fallback to text similarity on error
        return {
          content: chunk.content,
          documentId: chunk.document_id,
          metadata: chunk.metadata || {},
          similarity: calculateTextSimilarity(query, chunk.content),
        };
      }
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)
    .map(({ similarity, ...rest }) => rest);

  return results;
}

function calculateTextSimilarity(query: string, text: string): number {
  const queryWords = new Set(query.toLowerCase().split(/\s+/));
  const textWords = text.toLowerCase().split(/\s+/);
  let matches = 0;

  textWords.forEach((word) => {
    if (queryWords.has(word)) {
      matches++;
    }
  });

  return matches / Math.max(queryWords.size, 1);
}

// Create the RPC function for vector similarity search
export const createVectorSearchFunction = `
CREATE OR REPLACE FUNCTION match_document_chunks(
  query_embedding vector(1536),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  content text,
  document_id uuid,
  metadata jsonb,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    document_chunks.id,
    document_chunks.content,
    document_chunks.document_id,
    document_chunks.metadata,
    1 - (document_chunks.embedding <=> query_embedding) as similarity
  FROM document_chunks
  WHERE 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
  ORDER BY document_chunks.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
`;

