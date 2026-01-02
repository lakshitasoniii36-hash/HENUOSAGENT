import { generateText } from './groq';

// Fallback embedding since Groq doesn't support embeddings
// This uses a simple deterministic hashing approach to generate vectors
// Note: This is not semantic, but allows the application to run without OpenAI
export async function generateEmbedding(text: string): Promise<number[]> {
  console.log('Generating fallback embedding (Groq-only mode)');

  const embedding = new Array(1536).fill(0);
  const words = text.toLowerCase().split(/\s+/);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    for (let j = 0; j < word.length; j++) {
      const idx = (word.charCodeAt(j) * (i + 1) * (j + 1)) % 1536;
      embedding[idx] += 1 / words.length;
    }
  }

  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  if (magnitude > 0) {
    for (let i = 0; i < embedding.length; i++) {
      embedding[i] /= magnitude;
    }
  }

  return embedding;
}

export { generateText };
