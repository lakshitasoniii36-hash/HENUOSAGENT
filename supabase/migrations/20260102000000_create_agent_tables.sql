/*
  # Create tables for AI agents

  1. New Tables
    - `user_sessions`
      - `id` (uuid, primary key)
      - `session_id` (text, unique)
      - `agent_type` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `agent_memory`
      - `id` (uuid, primary key)
      - `session_id` (text, foreign key to user_sessions)
      - `agent_type` (text)
      - `key` (text)
      - `value` (jsonb)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `uploaded_documents`
      - `id` (uuid, primary key)
      - `session_id` (text)
      - `filename` (text)
      - `file_type` (text)
      - `file_size` (bigint)
      - `content` (text)
      - `metadata` (jsonb)
      - `created_at` (timestamptz)
    
    - `document_chunks`
      - `id` (uuid, primary key)
      - `document_id` (uuid, foreign key)
      - `chunk_index` (integer)
      - `content` (text)
      - `embedding` (vector(1536))
      - `metadata` (jsonb)
      - `created_at` (timestamptz)
    
    - `analysis_metadata`
      - `id` (uuid, primary key)
      - `session_id` (text)
      - `analysis_type` (text)
      - `file_name` (text)
      - `columns` (jsonb)
      - `row_count` (integer)
      - `metadata` (jsonb)
      - `created_at` (timestamptz)
    
    - `chess_games`
      - `id` (uuid, primary key)
      - `session_id` (text)
      - `fen` (text)
      - `move_history` (jsonb)
      - `current_turn` (text)
      - `game_state` (text)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for session-based access
*/

-- Enable vector extension for embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- User Sessions
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL UNIQUE,
  agent_type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_user_sessions_session_id ON user_sessions(session_id);
CREATE INDEX idx_user_sessions_agent_type ON user_sessions(agent_type);

-- Agent Memory
CREATE TABLE IF NOT EXISTS agent_memory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  agent_type text NOT NULL,
  key text NOT NULL,
  value jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(session_id, agent_type, key)
);

CREATE INDEX idx_agent_memory_session ON agent_memory(session_id, agent_type);

-- Uploaded Documents
CREATE TABLE IF NOT EXISTS uploaded_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  filename text NOT NULL,
  file_type text NOT NULL,
  file_size bigint NOT NULL,
  content text NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_uploaded_documents_session ON uploaded_documents(session_id);

-- Document Chunks (for RAG)
CREATE TABLE IF NOT EXISTS document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES uploaded_documents(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  embedding vector(1536),
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_document_chunks_document ON document_chunks(document_id);
CREATE INDEX idx_document_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops);

-- Analysis Metadata
CREATE TABLE IF NOT EXISTS analysis_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  analysis_type text NOT NULL,
  file_name text NOT NULL,
  columns jsonb NOT NULL,
  row_count integer NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_analysis_metadata_session ON analysis_metadata(session_id);

-- Chess Games
CREATE TABLE IF NOT EXISTS chess_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  fen text NOT NULL DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  move_history jsonb DEFAULT '[]',
  current_turn text NOT NULL DEFAULT 'white',
  game_state text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_chess_games_session ON chess_games(session_id);

-- Enable RLS
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_memory ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE chess_games ENABLE ROW LEVEL SECURITY;

-- RLS Policies (allow all for now - can be restricted by session_id later)
CREATE POLICY "Allow all operations on user_sessions"
  ON user_sessions
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on agent_memory"
  ON agent_memory
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on uploaded_documents"
  ON uploaded_documents
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on document_chunks"
  ON document_chunks
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on analysis_metadata"
  ON analysis_metadata
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on chess_games"
  ON chess_games
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

