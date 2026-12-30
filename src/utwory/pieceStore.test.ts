import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDb } from '../storage/index.ts';
import type { Piece } from './piece.ts';
import { createIndexedDbPieceStore, PieceStoreError } from './pieceStore.ts';

const piece = (id: string, createdAt: string): Piece => ({
  id, title: id, createdAt, instrument: 'Flet', beats: 4, beatType: 4, fifths: 0, clef: 'treble',
  bars: [[{ pitch: null, value: 'w', dots: 0 }]],
});

describe('piece store', () => {
  it('saves, replaces, lists the newest first and removes', async () => {
    const store = createIndexedDbPieceStore((onClose) => openDb({ name: 'pieces-test', onClose }));
    await store.save(piece('a', '2026-12-30T10:00:00.000Z'));
    await store.save(piece('b', '2026-12-31T10:00:00.000Z'));
    await store.save({ ...piece('a', '2026-12-30T10:00:00.000Z'), title: 'Nowa' });
    expect((await store.list()).map((p) => p.title)).toEqual(['b', 'Nowa']);
    await store.remove('b');
    expect((await store.list()).map((p) => p.id)).toEqual(['a']);
    await expect(store.save({ ...piece('c', 'x') })).rejects.toBeInstanceOf(PieceStoreError);
    await expect(store.save({ ...piece('c', '2026-12-30T10:00:00.000Z'), bars: [] })).rejects.toBeInstanceOf(PieceStoreError);
  });
});
