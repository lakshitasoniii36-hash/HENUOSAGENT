import { supabase } from '@/lib/supabase';
import { parsePDF, chunkText } from '@/lib/pdf';
import { storeDocumentChunks } from '@/lib/vector-db';
import { memoryStore, Document } from '@/lib/memory-store';
import { v4 as uuidv4 } from 'uuid';

// Helper: Save document to DB and Memory
async function saveDocument(docData: any): Promise<any> {
  const fullDoc = {
    ...docData,
    id: uuidv4(),
    created_at: new Date().toISOString(),
    metadata: docData.metadata || {}
  };

  // Try DB
  const { error } = await supabase.from('uploaded_documents').insert(fullDoc);
  if (error) {
    console.warn('RAG: DB save failed, using memory fallback', error.message);
  }

  // Always save to memory
  memoryStore.addDocument(fullDoc as Document);

  return fullDoc;
}

// Helper: Get documents
async function getDocs(sessionId: string): Promise<any[]> {
  const { data, error } = await supabase
    .from('uploaded_documents')
    .select('filename, content')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: false })
    .limit(3);

  if (!error && data && data.length > 0) return data;

  // Fallback to memory
  return memoryStore.getDocuments(sessionId).map(d => ({
    filename: d.filename,
    content: d.content
  })).slice(0, 3);
}

// Helper: Generate with Gemini
async function generateWithGemini(prompt: string, systemPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  // Combine system prompt and user prompt
  const fullPrompt = `${systemPrompt}\n\n${prompt}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: fullPrompt }]
      }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error: ${response.status} ${response.statusText} - ${errText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('Gemini returned empty response');
  }

  return text;
}

export async function processContextualRAG(
  input: string,
  sessionId?: string,
  file?: { buffer: Buffer; filename: string; type: string }
): Promise<string> {
  try {
    // If file is provided, process and store it
    if (file) {
      if (file.type !== 'application/pdf') {
        throw new Error('Only PDF files are supported');
      }

      const text = await parsePDF(file.buffer);

      if (!text || text.trim().length === 0) {
        throw new Error('PDF file appears to be empty or could not be parsed');
      }

      // Store document using helper (DB + Memory)
      const document = await saveDocument({
        session_id: sessionId || 'default',
        filename: file.filename,
        file_type: file.type,
        file_size: file.buffer.length,
        content: text,
      });

      // Chunk and store embeddings (Optional)
      try {
        const chunks = chunkText(text, 1000, 200);
        await storeDocumentChunks(document.id, chunks);
      } catch (chunkError) {
        console.warn('Vector storage failed (non-fatal for Long Context mode):', chunkError);
      }

      return `Document "${file.filename}" has been processed successfully. I have read the full content and am ready to answer your questions based ONLY on this document.`;
    }

    // If no file, perform query
    if (!input || input.trim().length === 0) {
      return 'Please provide a question about your documents, or upload a PDF file.';
    }

    // Fetch full document content using helper (DB or Memory)
    const documents = await getDocs(sessionId || 'default');

    if (!documents || documents.length === 0) {
      return 'No documents found for this session. Please upload a PDF document first. (Note: Refreshing the page starts a new session)';
    }

    // Build context from full documents
    const context = documents
      .map((doc) => `[Document: ${doc.filename}]\n${doc.content}`)
      .join('\n\n');

    // Generate answer using RAG (Gemini)
    const systemPrompt = `You are a strict QA assistant. You must answer questions based ONLY on the provided document context.
CRITICAL INSTRUCTIONS:
- Answer ONLY using facts from the provided context.
- If the answer is not in the context, explicitly say: "I cannot find the answer to this question in the provided document."
- Do NOT use outside knowledge.
- Do NOT make up information.
- Quote the document where possible to support your answer.`;

    const prompt = `Context from documents:
${context}

Question: ${input}

Answer based ONLY on the provided context.`;

    // Use Gemini
    const answer = await generateWithGemini(prompt, systemPrompt);

    // Add source references
    const sources = documents
      .map((doc, idx) => `[${idx + 1}] ${doc.filename}`)
      .join(', ');

    return `${answer}\n\nSources: ${sources}`;
  } catch (error) {
    console.error('Contextual RAG error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process contextual RAG request');
  }
}
