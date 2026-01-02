import { Chess } from 'chess.js';
import { supabase } from '@/lib/supabase';
import { getOrCreateSession } from '@/lib/session';
import { memoryStore, ChessGame } from '@/lib/memory-store';
import { v4 as uuidv4 } from 'uuid';

interface ChessMove {
  from: string;
  to: string;
  piece: string;
  notation: string;
  san?: string;
}

// Helper: Get game from DB or Memory
async function getGame(sessionId: string): Promise<ChessGame | null> {
  // Try DB first
  const { data, error } = await supabase
    .from('chess_games')
    .select('*')
    .eq('session_id', sessionId)
    .single();

  if (!error && data) return data;

  // Fallback to Memory
  return memoryStore.getChessGame(sessionId) || null;
}

// Helper: Save game (create or update)
async function saveGame(game: Partial<ChessGame> & { session_id: string }): Promise<ChessGame> {
  const now = new Date().toISOString();
  // Ensure we have an ID
  const gameData = {
    id: game.id || uuidv4(),
    created_at: game.created_at || now,
    updated_at: now,
    ...game
  } as ChessGame;

  // Try DB
  const { error } = await supabase
    .from('chess_games')
    .upsert(gameData);

  if (error) {
    console.warn('Chess Agent: DB save failed, using memory store.', error.message);
  }

  // Always save to Memory as backup
  memoryStore.setChessGame(game.session_id, gameData);

  return gameData;
}

export async function processChessAgent(
  input: string,
  sessionId?: string
): Promise<string> {
  try {
    // Get or create session
    const actualSessionId = await getOrCreateSession('chess-agent', sessionId);

    // Get or create game
    let game = await getGame(actualSessionId);

    const initialFEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

    if (!game) {
      // Create new game
      // We use our helper which tries DB and falls back to Memory
      game = await saveGame({
        session_id: actualSessionId,
        fen: initialFEN,
        current_turn: 'white',
        game_state: 'active',
        move_history: [],
      } as any);
    }

    if (!game) {
      throw new Error('Failed to initialize game');
    }

    // Initialize chess.js with current FEN
    const chess = new Chess(game.fen);
    const currentTurn = chess.turn() === 'w' ? 'white' : 'black';
    const moveHistory = (game.move_history as ChessMove[]) || [];

    // Parse input
    const lowerInput = input.toLowerCase().trim();

    // Check if input is a move (e.g., "e2e4", "e2 e4", or SAN like "e4")
    const movePattern = /([a-h][1-8])\s*([a-h][1-8])/i;
    const moveMatch = input.match(movePattern);

    if (moveMatch) {
      // User is making a move in coordinate notation
      const from = moveMatch[1].toLowerCase();
      const to = moveMatch[2].toLowerCase();

      if (currentTurn !== 'white') {
        return 'It is Black\'s turn. Please wait for the AI to move.';
      }

      try {
        // Validate and make user's move
        const move = chess.move({ from, to, promotion: 'q' });
        if (!move) {
          return `Invalid move: ${from}${to}. Please try a legal move.`;
        }

        const userMove: ChessMove = {
          from: move.from,
          to: move.to,
          piece: move.piece,
          notation: `${move.from}-${move.to}`,
          san: move.san,
        };

        // Check for game end
        if (chess.isGameOver()) {
          let result = '';
          if (chess.isCheckmate()) {
            result = 'Checkmate! White wins.';
          } else if (chess.isDraw()) {
            result = 'Draw!';
          } else if (chess.isStalemate()) {
            result = 'Stalemate!';
          }

          await saveGame({
            session_id: actualSessionId,
            id: game.id,
            fen: chess.fen(),
            current_turn: 'black',
            game_state: 'finished',
            move_history: [...moveHistory, userMove],
          });

          return `Your move: ${move.san}\n\n${result}\n\nGame over. Type "reset" to start a new game.`;
        }

        // Update game state after user move
        await saveGame({
          session_id: actualSessionId,
          id: game.id,
          fen: chess.fen(),
          current_turn: 'black',
          move_history: [...moveHistory, userMove],
        });

        // AI makes a move (Black's turn)
        const moves = chess.moves({ verbose: true });
        if (moves.length === 0) {
          return `Your move: ${move.san}\n\nNo legal moves available for Black. Game may be over.`;
        }

        // Use AI to select a move (or pick randomly for now)
        // In production, you could use a chess engine here
        const randomMove = moves[Math.floor(Math.random() * moves.length)];
        const aiMove = chess.move(randomMove);

        if (!aiMove) {
          return `Your move: ${move.san}\n\nError: AI could not make a move.`;
        }

        const aiMoveObj: ChessMove = {
          from: aiMove.from,
          to: aiMove.to,
          piece: aiMove.piece,
          notation: `${aiMove.from}-${aiMove.to}`,
          san: aiMove.san,
        };

        // Check for game end after AI move
        let gameStatus = '';
        if (chess.isGameOver()) {
          if (chess.isCheckmate()) {
            gameStatus = '\n\nCheckmate! Black wins.';
          } else if (chess.isDraw()) {
            gameStatus = '\n\nDraw!';
          } else if (chess.isStalemate()) {
            gameStatus = '\n\nStalemate!';
          }

          await saveGame({
            session_id: actualSessionId,
            id: game.id,
            fen: chess.fen(),
            current_turn: 'white',
            game_state: 'finished',
            move_history: [...moveHistory, userMove, aiMoveObj],
          });

          return `Your move: ${move.san}\nAI move (Black): ${aiMove.san}${gameStatus}\n\nGame over. Type "reset" to start a new game.`;
        }

        // Update game state after AI move
        await saveGame({
          session_id: actualSessionId,
          id: game.id,
          fen: chess.fen(),
          current_turn: 'white',
          move_history: [...moveHistory, userMove, aiMoveObj],
        });

        let response = `Your move: ${move.san}\nAI move (Black): ${aiMove.san}\n\n`;
        if (chess.isCheck()) {
          response += 'Check!\n';
        }
        response += `Current position (FEN): ${chess.fen()}\nIt is now White's turn.`;

        return response;
      } catch (error) {
        return `Invalid move: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`;
      }
    } else if (lowerInput.includes('fen') || lowerInput.includes('position')) {
      // Return current position
      return `Current position (FEN): ${chess.fen()}\nTurn: ${currentTurn}\nMove history: ${moveHistory.length} moves\n\nBoard:\n${chess.ascii()}`;
    } else if (lowerInput.includes('reset') || lowerInput.includes('new game')) {
      // Reset game
      await saveGame({
        session_id: actualSessionId,
        id: game.id,
        fen: initialFEN,
        current_turn: 'white',
        game_state: 'active',
        move_history: [],
      });

      return 'Game reset. Starting position. White to move.\n\nMake a move by entering squares like "e2e4" or "e2 e4".';
    } else if (lowerInput.includes('board') || lowerInput.includes('show')) {
      // Show board
      return `Current board:\n\n${chess.ascii()}\n\nFEN: ${chess.fen()}\nTurn: ${currentTurn}\nMoves: ${moveHistory.length}`;
    } else {
      return `Current game state:\n- FEN: ${chess.fen()}\n- Turn: ${currentTurn}\n- Moves: ${moveHistory.length}\n\nTo make a move, enter squares like "e2e4" or "e2 e4".\nTo see the board, type "board" or "show".\nTo reset, type "reset" or "new game".`;
    }
  } catch (error) {
    console.error('Chess Agent error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process chess agent request');
  }
}
