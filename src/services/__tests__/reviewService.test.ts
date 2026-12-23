import { asExpoDatabase, openNodeDatabase } from '@/testing/nodeDatabase';

import type * as ReviewService from '../reviewService';

let mockDatabase: ReturnType<typeof asExpoDatabase>;
let raw: ReturnType<typeof openNodeDatabase>;
const mockOpen = jest.fn((_name: string) => mockDatabase);

jest.mock('expo-sqlite', () => ({ openDatabaseSync: (name: string) => mockOpen(name) }));

/** Loads the service again, as a fresh app launch would, over the same stored data. */
function launch(): typeof ReviewService {
  jest.resetModules();
  return jest.requireActual('../reviewService');
}

beforeEach(() => {
  raw = openNodeDatabase();
  mockDatabase = asExpoDatabase(raw);
  mockOpen.mockClear();
});
afterEach(() => raw.close());

test('starts empty in round 1', () => {
  expect(launch().loadReview()).toEqual({ decisions: new Map(), round: 1, roundDeleted: 0 });
  expect(mockOpen).toHaveBeenCalledWith('swipeclean.db');
});

test('decisions and the round survive a relaunch', () => {
  const service = launch();
  service.saveDecision('ph://a', { decision: 'keep', round: 1 });
  service.saveDecision('ph://b', { decision: 'delete', round: 2 });
  service.saveRound(2);
  expect(launch().loadReview()).toEqual({
    decisions: new Map([
      ['ph://a', { decision: 'keep', round: 1 }],
      ['ph://b', { decision: 'delete', round: 2 }],
    ]),
    round: 2,
    roundDeleted: 0,
  });
});

test('a new decision replaces the old one, and can be removed', () => {
  const service = launch();
  service.saveDecision('ph://a', { decision: 'delete', round: 1 });
  service.saveDecision('ph://a', { decision: 'keep', round: 2 });
  expect(service.loadReview().decisions).toEqual(new Map([['ph://a', { decision: 'keep', round: 2 }]]));
  service.removeDecision('ph://a');
  expect(service.loadReview().decisions.size).toBe(0);
});

test('an unknown decision counts as not reviewed', () => {
  const service = launch();
  service.saveDecision('ph://a', { decision: 'keep', round: 1 });
  raw.exec("INSERT INTO decisions VALUES ('ph://b', 'maybe', 1)");
  expect([...service.loadReview().decisions.keys()]).toEqual(['ph://a']);
});

test('clearing removes everything, or nothing if it fails', () => {
  const service = launch();
  service.saveDecision('ph://a', { decision: 'delete', round: 3 });
  service.saveRound(3);
  raw.exec("CREATE TRIGGER fail BEFORE DELETE ON review_meta BEGIN SELECT RAISE(ABORT, 'full'); END");
  expect(() => service.clearReview()).toThrow();
  expect(service.loadReview()).toMatchObject({ round: 3 });
  expect(service.loadReview().decisions.size).toBe(1);

  raw.exec('DROP TRIGGER fail');
  service.clearReview();
  expect(service.loadReview()).toEqual({ decisions: new Map(), round: 1, roundDeleted: 0 });
});

test('loads a large history with one query for decisions', () => {
  const service = launch();
  service.loadReview();
  raw.exec(`WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000)
    INSERT INTO decisions SELECT 'ph://' || i, 'keep', 1 FROM n`);
  const getAll = jest.spyOn(mockDatabase, 'getAllSync');
  expect(service.loadReview().decisions.size).toBe(20_000);
  expect(getAll).toHaveBeenCalledTimes(1);
});

test('opening is tried again after it fails', () => {
  const service = launch();
  mockOpen.mockImplementationOnce(() => {
    throw new Error('disk');
  });
  expect(() => service.loadReview()).toThrow('disk');
  expect(service.loadReview().round).toBe(1);
});

test('recording a deletion forgets those photos and remembers the count', () => {
  const service = launch();
  for (const id of ['ph://a', 'ph://b', 'ph://c']) service.saveDecision(id, { decision: 'delete', round: 1 });
  service.saveDeletion(['ph://a', 'ph://b'], 2);
  const saved = launch().loadReview();
  expect([...saved.decisions.keys()]).toEqual(['ph://c']);
  expect(saved.roundDeleted).toBe(2);

  service.saveRound(2);
  expect(service.loadReview()).toMatchObject({ round: 2, roundDeleted: 0 });
});

test('a deletion is recorded completely or not at all', () => {
  const service = launch();
  service.saveDecision('ph://a', { decision: 'delete', round: 1 });
  raw.exec("CREATE TRIGGER fail BEFORE INSERT ON review_meta BEGIN SELECT RAISE(ABORT, 'full'); END");
  expect(() => service.saveDeletion(['ph://a'], 1)).toThrow();
  expect(service.loadReview()).toMatchObject({ roundDeleted: 0 });
  expect(service.loadReview().decisions.size).toBe(1);
});
