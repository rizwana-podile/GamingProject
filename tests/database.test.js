/**
 * Unit Test Suite - JSONDatabase Persistence Engine
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const JSONDatabase = require('../backend/database');

describe('JSONDatabase', () => {
  let tmpDir;
  let dbPath;
  let db;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aetheria-db-'));
    dbPath = path.join(tmpDir, 'data.json');
    db = new JSONDatabase(dbPath);
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('initializes default data file on disk and persists reloads', () => {
    expect(fs.existsSync(dbPath)).toBe(true);
    db.addScore('cybersnake', 'Nova', 1500);

    const reloaded = new JSONDatabase(dbPath);
    const board = reloaded.getLeaderboard('cybersnake');
    expect(board).toHaveLength(1);
    expect(board[0].username).toBe('Nova');
    expect(board[0].score).toBe(1500);
  });

  test('retains top 100 scores per game without evicting other games', () => {
    for (let i = 1; i <= 105; i++) {
      db.addScore('cybersnake', `P${i}`, i * 10);
    }
    db.addScore('racer', 'DriftKing', 5);

    expect(db.getLeaderboard('cybersnake')).toHaveLength(100);
    expect(db.getLeaderboard('cybersnake')[0].score).toBe(1050);
    expect(db.getLeaderboard('racer')).toHaveLength(1);
    expect(db.getTopScores(3, 'cybersnake')).toHaveLength(3);
  });

  test('rejects negative or non-numeric scores', () => {
    expect(() => db.addScore('cybersnake', 'Nova', -5)).toThrow();
    expect(() => db.addScore('cybersnake', 'Nova', 'abc')).toThrow();
  });

  test('creates users with case-insensitive lookup and prevents duplicates', () => {
    const user = db.createUser('AcePlayer', 'hashed_pw');
    expect(user.username).toBe('AcePlayer');
    expect(db.findUserByUsername('aceplayer').id).toBe(user.id);
    expect(() => db.createUser('ACEPLAYER', 'other')).toThrow('Username already exists');
  });

  test('saves and retrieves custom levels via both aliases', () => {
    const lvl1 = db.saveCustomLevel('Neon Maze', 'Kai', { walls: [[1, 1]] });
    const lvl2 = db.addCustomLevel('Boss Arena', '', { walls: [[2, 2]] });

    expect(db.getCustomLevels()).toHaveLength(2);
    expect(lvl2.author).toBe('Anonymous');
    expect(db.getCustomLevelById(lvl1.id).name).toBe('Neon Maze');
  });
});
