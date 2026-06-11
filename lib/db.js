import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { hashPassword } from './password.js';

// ---------------------------------------------------------------------------
// Singleton database connection.
// In Next.js dev the module can be re-evaluated on hot reload, so we cache the
// connection on globalThis to avoid opening the file repeatedly.
// ---------------------------------------------------------------------------
const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'research.db');

function createConnection() {
  mkdirSync(DB_DIR, { recursive: true });
  const conn = new DatabaseSync(DB_PATH);
  conn.exec('PRAGMA journal_mode = WAL;');
  conn.exec('PRAGMA busy_timeout = 5000;');
  conn.exec('PRAGMA foreign_keys = ON;');
  migrate(conn);
  seed(conn);
  return conn;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name          TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user',      -- 'user' | 'admin'
      organization  TEXT,
      department    TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 공모 (Research call)
    CREATE TABLE IF NOT EXISTS calls (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      code          TEXT NOT NULL UNIQUE,
      title         TEXT NOT NULL,
      field         TEXT,
      description   TEXT,
      total_budget  INTEGER NOT NULL DEFAULT 0,
      max_projects  INTEGER NOT NULL DEFAULT 1,
      opens_at      TEXT,
      closes_at     TEXT,
      starts_at     TEXT,
      ends_at       TEXT,
      status        TEXT NOT NULL DEFAULT 'draft',     -- draft | open | closed
      created_by    INTEGER REFERENCES users(id),
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 선정 (Application to a call)
    CREATE TABLE IF NOT EXISTS applications (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      call_id          INTEGER NOT NULL REFERENCES calls(id),
      applicant_id     INTEGER NOT NULL REFERENCES users(id),
      title            TEXT NOT NULL,
      summary          TEXT,
      plan             TEXT,
      requested_budget INTEGER NOT NULL DEFAULT 0,
      status           TEXT NOT NULL DEFAULT 'submitted', -- submitted | reviewing | selected | rejected
      score            INTEGER,
      review_comment   TEXT,
      created_at       TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at      TEXT
    );

    -- 관리 (Project created from a selected application)
    CREATE TABLE IF NOT EXISTS projects (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      code           TEXT NOT NULL UNIQUE,
      application_id INTEGER NOT NULL REFERENCES applications(id),
      call_id        INTEGER NOT NULL REFERENCES calls(id),
      pi_id          INTEGER NOT NULL REFERENCES users(id),  -- principal investigator
      title          TEXT NOT NULL,
      budget         INTEGER NOT NULL DEFAULT 0,
      progress       INTEGER NOT NULL DEFAULT 0,             -- 0..100
      status         TEXT NOT NULL DEFAULT 'active',         -- active | completed | suspended
      started_at     TEXT,
      ended_at       TEXT,
      created_at     TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- 마무리/관리 (Progress & final reports)
    CREATE TABLE IF NOT EXISTS reports (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id  INTEGER NOT NULL REFERENCES projects(id),
      kind        TEXT NOT NULL DEFAULT 'progress',          -- progress | final
      title       TEXT NOT NULL,
      period      TEXT,
      content     TEXT,
      budget_used INTEGER NOT NULL DEFAULT 0,
      progress    INTEGER,                                   -- reported progress at submission
      status      TEXT NOT NULL DEFAULT 'submitted',         -- submitted | approved | revision
      feedback    TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      reviewed_at TEXT
    );

    -- Activity log (audit trail across the whole lifecycle)
    CREATE TABLE IF NOT EXISTS activities (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id    INTEGER REFERENCES users(id),
      action      TEXT NOT NULL,
      entity      TEXT,
      entity_id   INTEGER,
      detail      TEXT,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function seed(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (count > 0) return;

  const insertUser = db.prepare(
    `INSERT INTO users (email, password_hash, name, role, organization, department)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  insertUser.run('admin@lab.kr', hashPassword('admin1234'), '관리자', 'admin', '한국연구재단', '연구관리부');
  insertUser.run('hong@univ.kr', hashPassword('user1234'), '홍길동', 'user', '서울대학교', '컴퓨터공학부');
  insertUser.run('kim@univ.kr', hashPassword('user1234'), '김연구', 'user', 'KAIST', '전기전자공학부');

  // A sample open call so the system is not empty on first run.
  const call = db
    .prepare(
      `INSERT INTO calls (code, title, field, description, total_budget, max_projects,
                          opens_at, closes_at, starts_at, ends_at, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, date('now','-7 day'), date('now','+30 day'),
               date('now','+45 day'), date('now','+410 day'), 'open', 1)`
    )
    .run(
      'CALL-2026-001',
      '2026년 인공지능 기초연구 지원사업',
      'AI/데이터',
      '인공지능 핵심 원천기술 확보를 위한 기초연구를 지원합니다. 신진연구자 우대.',
      500000000,
      5
    );

  db.prepare(
    `INSERT INTO activities (actor_id, action, entity, entity_id, detail)
     VALUES (1, 'call.open', 'call', ?, '공모 등록 및 공개')`
  ).run(call.lastInsertRowid);
}

// Lazy connection: only open the database the first time a query actually runs.
// This keeps `next build` page-data collection (which merely imports modules)
// from opening the DB across multiple worker processes and deadlocking on WAL.
function getConnection() {
  const g = globalThis;
  return g.__researchDb ?? (g.__researchDb = createConnection());
}

export const db = new Proxy(
  {},
  {
    get(_target, prop) {
      const conn = getConnection();
      const value = conn[prop];
      return typeof value === 'function' ? value.bind(conn) : value;
    },
  }
);
