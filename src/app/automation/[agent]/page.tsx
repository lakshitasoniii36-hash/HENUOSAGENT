'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, Loader2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

type AgentConfig = {
  name: string;
  placeholder: string;
  endpoint: string;
  supportsFileUpload: boolean;
  fileAccept?: string;
  fileLabel?: string;
};

const agentConfigs: Record<string, AgentConfig> = {
  'contextual-rag': {
    name: 'Contextual RAG Agent',
    placeholder: 'Ask a question about your documents...',
    endpoint: '/api/agents/contextual-rag',
    supportsFileUpload: true,
    fileAccept: '.pdf',
    fileLabel: 'Upload PDF',
  },
  'news-podcast': {
    name: 'AI News & Podcast',
    placeholder: 'What topic would you like news about?',
    endpoint: '/api/agents/news-podcast',
    supportsFileUpload: false,
  },
  'travel-agent': {
    name: 'AI Travel Agent',
    placeholder: 'Where would you like to travel?',
    endpoint: '/api/agents/travel-agent',
    supportsFileUpload: false,
  },
  'teaching-agent': {
    name: 'AI Teaching Team',
    placeholder: 'What would you like to learn today?',
    endpoint: '/api/agents/teaching-agent',
    supportsFileUpload: false,
  },
  'chess-agent': {
    name: 'AI Chess Agent',
    placeholder: 'Enter your chess position in FEN notation...',
    endpoint: '/api/agents/chess-agent',
    supportsFileUpload: false,
  },
  'data-analysis': {
    name: 'AI Data Analysis',
    placeholder: 'Describe your data analysis needs...',
    endpoint: '/api/agents/data-analysis',
    supportsFileUpload: true,
    fileAccept: '.csv',
    fileLabel: 'Upload CSV',
  },
};

export default function AutomationPage() {
  const params = useParams();
  const agentId = params.agent as string;
  const config = agentConfigs[agentId];

  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() && !file) return;

    setLoading(true);
    setError('');
    setOutput('');

    try {
      let response: Response;

      // 1. Determine how to send the data (FormData for files, JSON for text)
      if (config.supportsFileUpload || agentId === 'contextual-rag') {
        const formData = new FormData();
        formData.append('input', input);
        if (file) {
          formData.append('file', file);
        }
        if (sessionId) {
          formData.append('sessionId', sessionId);
        }

        response = await fetch(config.endpoint, {
          method: 'POST',
          body: formData,
        });
      } else {
        // Use JSON for other agents
        response = await fetch(config.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ input, sessionId }),
        });
      }

      // 2. Check if the server responded correctly
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to process request');
      }

      // 3. Process the result
      const data = await response.json();
      setOutput(data.output);

      if (data.sessionId) {
        setSessionId(data.sessionId);
      }

      // 4. Clean up
      if (file) {
        setFile(null);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Agent Not Found</h1>
          <Link href="/" className="text-purple-400 hover:text-purple-300">
            ← Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Agents
          </Link>

          <h1 className="text-4xl font-bold mb-8 bg-gradient-to-r from-white via-purple-200 to-purple-400 bg-clip-text text-transparent">
            {config.name}
          </h1>

          <div className="glassmorphism rounded-2xl p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {config.supportsFileUpload && (
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-500/20 text-purple-300 cursor-pointer hover:bg-purple-500/30 transition-colors">
                    <Upload className="w-4 h-4" />
                    {file ? file.name : config.fileLabel}
                    <input
                      type="file"
                      accept={config.fileAccept}
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  {file && (
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="text-gray-400 hover:text-white"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}

              <div className="flex gap-4">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={config.placeholder}
                  className="flex-1 px-4 py-3 rounded-lg bg-white/5 border border-white/10 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={loading || (!input.trim() && !file)}
                  className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                  {loading ? 'Processing...' : 'Send'}
                </button>
              </div>
            </form>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 rounded-lg bg-red-500/20 border border-red-500/50 text-red-300"
              >
                {error}
              </motion.div>
            )}

            {output && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-6 rounded-lg bg-white/5 border border-white/10"
              >
                <h3 className="text-lg font-semibold text-white mb-4">Response</h3>
                <div className="text-gray-300 whitespace-pre-wrap">{output}</div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}