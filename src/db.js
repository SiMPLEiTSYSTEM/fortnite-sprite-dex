const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || '/data/db/sprites.db';

// Ensure the directory for the DB exists
const dbDir = path.dirname(DB_PATH);
try {
  fs.mkdirSync(dbDir, { recursive: true });
} catch (err) {
  // ignore if it already exists
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL COLLATE NOCASE,
      password TEXT NOT NULL,
      is_admin INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sprites (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      variant TEXT,
      rarity TEXT NOT NULL,
      drop_rate TEXT,
      ability TEXT NOT NULL,
      ability_levels TEXT,
      summon_cost INTEGER,
      is_released INTEGER DEFAULT 1,
      emoji TEXT,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_sprites (
      user_id INTEGER NOT NULL,
      sprite_id INTEGER NOT NULL,
      level INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, sprite_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (sprite_id) REFERENCES sprites(id)
    );
  `);
}

function seedSprites() {
  const seedPath = path.join(__dirname, '..', 'data', 'sprites.json');
  const sprites = JSON.parse(fs.readFileSync(seedPath, 'utf-8'));

  const insert = db.prepare(`
    INSERT OR IGNORE INTO sprites
      (id, name, type, variant, rarity, drop_rate, ability, ability_levels, summon_cost, is_released, emoji, sort_order)
    VALUES
      (@id, @name, @type, @variant, @rarity, @drop_rate, @ability, @ability_levels, @summon_cost, @is_released, @emoji, @sort_order)
  `);

  let seeded = 0;
  const insertMany = db.transaction((rows) => {
    for (const s of rows) {
      const info = insert.run({
        id: s.id,
        name: s.name,
        type: s.type,
        variant: s.variant ?? null,
        rarity: s.rarity,
        drop_rate: s.drop_rate ?? null,
        ability: s.ability,
        ability_levels: s.ability_levels ?? null,
        summon_cost: s.summon_cost ?? null,
        is_released: s.is_released === false ? 0 : 1,
        emoji: s.emoji ?? null,
        sort_order: s.sort_order ?? 0
      });
      if (info.changes > 0) seeded++;
    }
  });
  insertMany(sprites);
  console.log(`Seeded ${seeded} new sprite(s)`);
}

function ensureDefaultAdmin() {
  const row = db.prepare('SELECT COUNT(*) AS c FROM users').get();
  if (row.c === 0) {
    const hash = bcrypt.hashSync('admin', 10);
    db.prepare('INSERT INTO users (username, password, is_admin) VALUES (?, ?, 1)').run('admin', hash);
    console.log('Created default admin user: admin / admin');
  }
}

function bootstrap() {
  init();
  seedSprites();
  ensureDefaultAdmin();
}

module.exports = { db, bootstrap };
