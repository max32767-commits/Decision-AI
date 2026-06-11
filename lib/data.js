import { db } from './db.js';

export function logActivity(actorId, action, entity, entityId, detail) {
  db.prepare(
    `INSERT INTO activities (actor_id, action, entity, entity_id, detail)
     VALUES (?, ?, ?, ?, ?)`
  ).run(actorId ?? null, action, entity ?? null, entityId ?? null, detail ?? null);
}

export function recentActivities(limit = 12) {
  return db
    .prepare(
      `SELECT a.*, u.name AS actor_name
         FROM activities a
         LEFT JOIN users u ON u.id = a.actor_id
        ORDER BY a.id DESC
        LIMIT ?`
    )
    .all(limit);
}

// ---- Calls ----
export function openCalls() {
  return db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM applications a WHERE a.call_id = c.id) AS application_count
         FROM calls c
        WHERE c.status = 'open'
        ORDER BY c.closes_at ASC`
    )
    .all();
}

export function allCalls() {
  return db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM applications a WHERE a.call_id = c.id) AS application_count,
              (SELECT COUNT(*) FROM applications a WHERE a.call_id = c.id AND a.status = 'selected') AS selected_count
         FROM calls c
        ORDER BY c.id DESC`
    )
    .all();
}

export function getCall(id) {
  return db.prepare('SELECT * FROM calls WHERE id = ?').get(Number(id));
}

// ---- Applications ----
export function applicationsByUser(userId) {
  return db
    .prepare(
      `SELECT a.*, c.title AS call_title, c.code AS call_code
         FROM applications a
         JOIN calls c ON c.id = a.call_id
        WHERE a.applicant_id = ?
        ORDER BY a.id DESC`
    )
    .all(Number(userId));
}

export function allApplications(status) {
  const base = `
    SELECT a.*, c.title AS call_title, c.code AS call_code,
           u.name AS applicant_name, u.organization AS applicant_org
      FROM applications a
      JOIN calls c ON c.id = a.call_id
      JOIN users u ON u.id = a.applicant_id`;
  if (status) {
    return db.prepare(`${base} WHERE a.status = ? ORDER BY a.id DESC`).all(status);
  }
  return db.prepare(`${base} ORDER BY a.id DESC`).all();
}

export function getApplication(id) {
  return db
    .prepare(
      `SELECT a.*, c.title AS call_title, c.code AS call_code, c.status AS call_status,
              u.name AS applicant_name, u.organization AS applicant_org, u.email AS applicant_email
         FROM applications a
         JOIN calls c ON c.id = a.call_id
         JOIN users u ON u.id = a.applicant_id
        WHERE a.id = ?`
    )
    .get(Number(id));
}

export function hasApplied(callId, userId) {
  return !!db
    .prepare('SELECT id FROM applications WHERE call_id = ? AND applicant_id = ?')
    .get(Number(callId), Number(userId));
}

// ---- Projects ----
export function projectsByUser(userId) {
  return db
    .prepare(
      `SELECT p.*, c.title AS call_title
         FROM projects p
         JOIN calls c ON c.id = p.call_id
        WHERE p.pi_id = ?
        ORDER BY p.id DESC`
    )
    .all(Number(userId));
}

export function allProjects() {
  return db
    .prepare(
      `SELECT p.*, u.name AS pi_name, u.organization AS pi_org, c.title AS call_title
         FROM projects p
         JOIN users u ON u.id = p.pi_id
         JOIN calls c ON c.id = p.call_id
        ORDER BY p.id DESC`
    )
    .all();
}

export function getProject(id) {
  return db
    .prepare(
      `SELECT p.*, u.name AS pi_name, u.organization AS pi_org, u.email AS pi_email,
              c.title AS call_title, c.code AS call_code
         FROM projects p
         JOIN users u ON u.id = p.pi_id
         JOIN calls c ON c.id = p.call_id
        WHERE p.id = ?`
    )
    .get(Number(id));
}

// ---- Reports ----
export function reportsByProject(projectId) {
  return db
    .prepare('SELECT * FROM reports WHERE project_id = ? ORDER BY id DESC')
    .all(Number(projectId));
}

export function getReport(id) {
  return db
    .prepare(
      `SELECT r.*, p.title AS project_title, p.code AS project_code, p.pi_id,
              u.name AS pi_name
         FROM reports r
         JOIN projects p ON p.id = r.project_id
         JOIN users u ON u.id = p.pi_id
        WHERE r.id = ?`
    )
    .get(Number(id));
}

export function pendingReports() {
  return db
    .prepare(
      `SELECT r.*, p.title AS project_title, p.code AS project_code, u.name AS pi_name
         FROM reports r
         JOIN projects p ON p.id = r.project_id
         JOIN users u ON u.id = p.pi_id
        WHERE r.status = 'submitted'
        ORDER BY r.id DESC`
    )
    .all();
}

export function allReports() {
  return db
    .prepare(
      `SELECT r.*, p.title AS project_title, p.code AS project_code, u.name AS pi_name
         FROM reports r
         JOIN projects p ON p.id = r.project_id
         JOIN users u ON u.id = p.pi_id
        ORDER BY r.id DESC`
    )
    .all();
}
