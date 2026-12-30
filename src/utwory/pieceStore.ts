/** The player's own pieces (`pieces`, migration v9). They stay on this phone. */
import { createConnection, type OpenConnection } from '../storage/index.ts';
import { places, type Piece } from './piece.ts';

export interface PieceStore {
  /** Adds the piece or replaces the one with the same id. */
  save(piece: Piece): Promise<void>;
  /** Newest first. */
  list(): Promise<Piece[]>;
  remove(id: string): Promise<void>;
}

export class PieceStoreError extends Error {
  constructor() {
    super('Invalid piece');
    this.name = 'PieceStoreError';
  }
}

const PIECES = 'pieces';
const BY_CREATED = 'byCreated';

export function createIndexedDbPieceStore(open?: OpenConnection): PieceStore {
  const db = createConnection(open);
  return {
    async save(piece) {
      const ok = piece.id && piece.title.trim() && Number.isFinite(Date.parse(piece.createdAt)) && places(piece).length > 0;
      if (!ok) throw new PieceStoreError();
      await (await db()).put(PIECES, piece);
    },
    async list() {
      const rows = (await (await db()).getAllFromIndex(PIECES, BY_CREATED)) as Piece[];
      return rows.reverse();
    },
    async remove(id) {
      await (await db()).delete(PIECES, id);
    },
  };
}
