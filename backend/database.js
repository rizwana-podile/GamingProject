/**
 * Aetheria Backend - In-Memory Database & JSON Persistence Engine
 * Stores per-game leaderboards, custom levels, and user accounts/profiles.
 */

const fs = require('fs');
const path = require('path');

const MAX_SCORES_PER_GAME = 100;

class JSONDatabase {
  constructor(dbFilePath = path.join(__dirname, 'data.json')) {
    this.filePath = dbFilePath;
    this._seq = 0;
    this.data = this._defaultData();
    this.load();
  }

  _defaultData() {
    return {
      leaderboards: [],
      users: {},
      customLevels: []
    };
  }

  _nextId(prefix) {
    this._seq += 1;
    return `${prefix}_${Date.now()}_${this._seq}`;
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        this.data = {
          leaderboards: Array.isArray(parsed.leaderboards) ? parsed.leaderboards : [],
          users: parsed.users && typeof parsed.users === 'object' && !Array.isArray(parsed.users) ? parsed.users : {},
          customLevels: Array.isArray(parsed.customLevels) ? parsed.customLevels : []
        };
      } else {
        this.save();
      }
    } catch (e) {
      console.warn('[JSONDatabase] Could not read db file, initializing default data', e);
      this.data = this._defaultData();
    }
  }

  save() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
      return true;
    } catch (e) {
      console.error('[JSONDatabase] Save error:', e);
      return false;
    }
  }

  addScore(game, username, score, metadata = {}) {
    const cleanGame = typeof game === 'string' && game.trim() ? game.trim() : 'cybersnake';
    const cleanUser = typeof username === 'string' && username.trim() ? username.trim().slice(0, 32) : 'Anonymous';
    const numericScore = Number(score);

    if (!Number.isFinite(numericScore) || numericScore < 0) {
      throw new Error('Score must be a non-negative finite number');
    }

    const entry = {
      id: this._nextId('score'),
      game: cleanGame,
      username: cleanUser,
      score: Math.floor(numericScore),
      mode: metadata.mode || 'classic',
      level: Number.isFinite(Number(metadata.level)) ? Number(metadata.level) : 1,
      date: new Date().toISOString()
    };

    this.data.leaderboards.push(entry);

    // Keep top MAX_SCORES_PER_GAME entries per game so one game cannot evict others
    const perGameCounts = new Map();
    this.data.leaderboards.sort((a, b) => b.score - a.score);
    this.data.leaderboards = this.data.leaderboards.filter((item) => {
      const count = perGameCounts.get(item.game) || 0;
      if (count >= MAX_SCORES_PER_GAME) return false;
      perGameCounts.set(item.game, count + 1);
      return true;
    });

    this.save();
    return entry;
  }

  getLeaderboard(game, limit = MAX_SCORES_PER_GAME) {
    const safeLimit = Math.max(1, Math.min(MAX_SCORES_PER_GAME, parseInt(limit, 10) || MAX_SCORES_PER_GAME));
    const list = game
      ? this.data.leaderboards.filter((item) => item.game === game)
      : this.data.leaderboards;
    return list.slice(0, safeLimit);
  }

  getTopScores(limit = 10, game = null) {
    return this.getLeaderboard(game, limit);
  }

  findUserByUsername(username) {
    if (typeof username !== 'string' || !username.trim()) return null;
    const key = username.trim().toLowerCase();
    return this.data.users[key] || null;
  }

  createUser(username, passwordHash, extra = {}) {
    if (typeof username !== 'string' || username.trim().length < 2) {
      throw new Error('Username must be at least 2 characters');
    }
    if (typeof passwordHash !== 'string' || !passwordHash) {
      throw new Error('Password hash is required');
    }

    const cleanName = username.trim();
    const key = cleanName.toLowerCase();
    if (this.data.users[key]) {
      throw new Error('Username already exists');
    }

    const user = {
      id: this._nextId('user'),
      username: cleanName,
      passwordHash,
      createdAt: new Date().toISOString(),
      stats: {
        gamesPlayed: 0,
        bestScore: 0
      },
      ...extra
    };

    this.data.users[key] = user;
    this.save();
    return user;
  }

  saveCustomLevel(name, author, levelData) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new Error('Level name is required');
    }
    if (!levelData) {
      throw new Error('Level data is required');
    }

    const level = {
      id: this._nextId('level'),
      name: name.trim().slice(0, 64),
      author: typeof author === 'string' && author.trim() ? author.trim().slice(0, 32) : 'Anonymous',
      data: levelData,
      createdAt: new Date().toISOString()
    };
    this.data.customLevels.push(level);
    this.save();
    return level;
  }

  addCustomLevel(title, author, levelData) {
    return this.saveCustomLevel(title, author, levelData);
  }

  getCustomLevels() {
    return this.data.customLevels;
  }

  getCustomLevelById(id) {
    return this.data.customLevels.find((lvl) => lvl.id === id) || null;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JSONDatabase;
}
