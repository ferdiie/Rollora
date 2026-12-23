type Value = string | number | null;

/** The part of Node's built-in SQLite that tests use. */
interface NodeDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => {
    run: (...params: Value[]) => unknown;
    all: (...params: Value[]) => unknown[];
    get: (...params: Value[]) => unknown;
  };
  close: () => void;
}

export function openNodeDatabase(): NodeDatabase {
  const { DatabaseSync } = jest.requireActual('node:sqlite');
  return new DatabaseSync(':memory:');
}

/** Runs expo-sqlite's calls on Node's own SQLite, so tests exercise the real SQL. */
export function asExpoDatabase(db: NodeDatabase) {
  return {
    execSync: (sql: string) => db.exec(sql),
    runSync: (sql: string, ...params: Value[]) => db.prepare(sql).run(...params),
    getAllSync: (sql: string, ...params: Value[]) => db.prepare(sql).all(...params),
    getFirstSync: (sql: string, ...params: Value[]) => db.prepare(sql).get(...params) ?? null,
    withTransactionSync(task: () => void) {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
