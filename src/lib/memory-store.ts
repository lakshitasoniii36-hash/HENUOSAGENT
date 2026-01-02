/**
 * In-Memory Fallback Store
 * Used when Supabase tables are missing or not configured.
 * Note: Data persists only while the server is running.
 */

// Documents interface
export interface Document {
    id: string;
    session_id: string;
    filename: string;
    file_type: string;
    file_size: number;
    content: string;
    metadata: Record<string, any>;
    created_at: string;
}

// Chess Game interface
export interface ChessGame {
    id: string;
    session_id: string;
    fen: string;
    move_history: any[];
    current_turn: string;
    game_state: string;
    created_at: string;
    updated_at: string;
}

class MemoryStore {
    private documents: Map<string, Document[]> = new Map();
    private chessGames: Map<string, ChessGame> = new Map();

    // Documents
    addDocument(doc: Document): void {
        const sessionDocs = this.documents.get(doc.session_id) || [];
        sessionDocs.push(doc);
        this.documents.set(doc.session_id, sessionDocs);
    }

    getDocuments(sessionId: string): Document[] {
        return this.documents.get(sessionId) || [];
    }

    // Chess Games
    getChessGame(sessionId: string): ChessGame | undefined {
        return this.chessGames.get(sessionId);
    }

    setChessGame(sessionId: string, game: ChessGame): void {
        this.chessGames.set(sessionId, game);
    }

    updateChessGame(sessionId: string, updates: Partial<ChessGame>): void {
        const game = this.chessGames.get(sessionId);
        if (game) {
            this.chessGames.set(sessionId, { ...game, ...updates, updated_at: new Date().toISOString() });
        }
    }
}

// Global instance
export const memoryStore = new MemoryStore();
