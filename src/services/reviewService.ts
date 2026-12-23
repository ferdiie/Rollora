import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { Decision, SavedDecision, SavedReview } from '@/types/review';

/**
 * The only file that stores review progress. Calls are synchronous, so saves can't overlap or
 * finish out of order, and they throw when saving fails.
 */

const FIRST_ROUND = 1;

let database: SQLiteDatabase | null = null;

function open(): SQLiteDatabase {
  if (!database) {
    const opened = openDatabaseSync('swipeclean.db');
    opened.execSync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS decisions (
        photo_id TEXT PRIMARY KEY NOT NULL,
        decision TEXT NOT NULL,
        round INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS review_meta (key TEXT PRIMARY KEY NOT NULL, value INTEGER NOT NULL);
    `);
    database = opened;
  }
  return database;
}

function isDecision(value: string): value is Decision {
  return value === 'keep' || value === 'delete';
}

type MetaKey = 'round' | 'round_deleted';

function readNumber(db: SQLiteDatabase, key: MetaKey): number | undefined {
  return db.getFirstSync<{ value: number }>('SELECT value FROM review_meta WHERE key = ?', key)?.value;
}

function writeNumber(db: SQLiteDatabase, key: MetaKey, value: number) {
  db.runSync(
    `INSERT INTO review_meta (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}

export function loadReview(): SavedReview {
  const db = open();
  const rows = db.getAllSync<{ photo_id: string; decision: string; round: number }>(
    'SELECT photo_id, decision, round FROM decisions'
  );
  const decisions = new Map<string, SavedDecision>();
  for (const { photo_id, decision, round } of rows) {
    if (isDecision(decision)) decisions.set(photo_id, { decision, round });
  }
  return {
    decisions,
    round: readNumber(db, 'round') ?? FIRST_ROUND,
    roundDeleted: readNumber(db, 'round_deleted') ?? 0,
  };
}

export function saveDecision(photoId: string, { decision, round }: SavedDecision): void {
  open().runSync(
    `INSERT INTO decisions (photo_id, decision, round) VALUES (?, ?, ?)
     ON CONFLICT (photo_id) DO UPDATE SET decision = excluded.decision, round = excluded.round`,
    photoId,
    decision,
    round
  );
}

export function removeDecision(photoId: string): void {
  open().runSync('DELETE FROM decisions WHERE photo_id = ?', photoId);
}

/** Starts a round, in which nothing has been deleted yet. */
export function saveRound(round: number): void {
  const db = open();
  db.withTransactionSync(() => {
    writeNumber(db, 'round', round);
    writeNumber(db, 'round_deleted', 0);
  });
}

/** Forgets photos that were deleted from the library, and saves the round's new total. */
export function saveDeletion(photoIds: string[], roundDeleted: number): void {
  const db = open();
  db.withTransactionSync(() => {
    for (const photoId of photoIds) db.runSync('DELETE FROM decisions WHERE photo_id = ?', photoId);
    writeNumber(db, 'round_deleted', roundDeleted);
  });
}

/** Forgets every decision. It does not touch the photo library. */
export function clearReview(): void {
  const db = open();
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM decisions');
    db.runSync('DELETE FROM review_meta');
  });
}
