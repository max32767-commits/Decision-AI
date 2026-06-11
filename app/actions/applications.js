'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { logActivity, getCall, getApplication, hasApplied } from '@/lib/data';

async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error('로그인이 필요합니다.');
  return user;
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('권한이 없습니다.');
  return user;
}

function nextProjectCode() {
  const year = new Date().getFullYear();
  const { n } = db
    .prepare(`SELECT COUNT(*) AS n FROM projects WHERE code LIKE ?`)
    .get(`PRJ-${year}-%`);
  return `PRJ-${year}-${String(n + 1).padStart(3, '0')}`;
}

// --- 연구자: 신청 (선정 단계 진입) ---
export async function applyAction(prevState, formData) {
  const user = await requireUser();
  const callId = Number(formData.get('call_id'));
  const call = getCall(callId);
  if (!call || call.status !== 'open') return { error: '신청할 수 없는 공모입니다.' };
  if (hasApplied(callId, user.id)) return { error: '이미 신청한 공모입니다.' };

  const get = (k) => String(formData.get(k) || '').trim();
  const title = get('title');
  if (!title) return { error: '과제명을 입력하세요.' };

  const info = db
    .prepare(
      `INSERT INTO applications (call_id, applicant_id, title, summary, plan, requested_budget, status)
       VALUES (?, ?, ?, ?, ?, ?, 'submitted')`
    )
    .run(callId, user.id, title, get('summary'), get('plan'), Number(formData.get('requested_budget') || 0));

  logActivity(user.id, 'application.submit', 'application', Number(info.lastInsertRowid), title);
  redirect('/applications');
}

// --- 관리자: 심사/선정 ---
export async function reviewApplicationAction(formData) {
  const admin = await requireAdmin();
  const id = Number(formData.get('id'));
  const decision = String(formData.get('decision')); // reviewing | selected | rejected
  const score = formData.get('score') ? Number(formData.get('score')) : null;
  const comment = String(formData.get('review_comment') || '').trim();

  const app = getApplication(id);
  if (!app) throw new Error('신청을 찾을 수 없습니다.');

  if (!['reviewing', 'selected', 'rejected'].includes(decision)) return;

  db.prepare(
    `UPDATE applications
        SET status = ?, score = ?, review_comment = ?, reviewed_at = datetime('now')
      WHERE id = ?`
  ).run(decision, score, comment, id);

  logActivity(admin.id, `application.${decision}`, 'application', id, app.title);

  // 선정되면 과제(프로젝트)를 생성하여 관리 단계로 전환
  if (decision === 'selected') {
    const existing = db.prepare('SELECT id FROM projects WHERE application_id = ?').get(id);
    if (!existing) {
      const call = getCall(app.call_id);
      const info = db
        .prepare(
          `INSERT INTO projects (code, application_id, call_id, pi_id, title, budget,
                                 progress, status, started_at, ended_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, 'active', ?, ?)`
        )
        .run(
          nextProjectCode(),
          id,
          app.call_id,
          app.applicant_id,
          app.title,
          app.requested_budget,
          call?.starts_at || null,
          call?.ends_at || null
        );
      logActivity(admin.id, 'project.create', 'project', Number(info.lastInsertRowid), app.title);
    }
  }

  revalidatePath('/admin/applications');
  revalidatePath(`/admin/applications/${id}`);
  revalidatePath('/admin/projects');
}
