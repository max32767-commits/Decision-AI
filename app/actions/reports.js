'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { logActivity, getProject, getReport } from '@/lib/data';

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

// 연구자: 보고서 제출 (관리/마무리 단계)
export async function submitReportAction(prevState, formData) {
  const user = await requireUser();
  const projectId = Number(formData.get('project_id'));
  const project = getProject(projectId);
  if (!project) return { error: '과제를 찾을 수 없습니다.' };
  if (project.pi_id !== user.id) return { error: '본인 과제만 보고할 수 있습니다.' };

  const get = (k) => String(formData.get(k) || '').trim();
  const kind = get('kind') === 'final' ? 'final' : 'progress';
  const title = get('title');
  if (!title) return { error: '보고서 제목을 입력하세요.' };

  const reportedProgress = formData.get('progress') ? Number(formData.get('progress')) : null;

  const info = db
    .prepare(
      `INSERT INTO reports (project_id, kind, title, period, content, budget_used, progress, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted')`
    )
    .run(
      projectId,
      kind,
      title,
      get('period'),
      get('content'),
      Number(formData.get('budget_used') || 0),
      reportedProgress
    );

  logActivity(user.id, `report.submit.${kind}`, 'report', Number(info.lastInsertRowid), title);
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}

// 관리자: 보고서 검토 (승인/보완요청). 최종보고 승인 시 과제 완료 처리.
export async function reviewReportAction(formData) {
  const admin = await requireAdmin();
  const id = Number(formData.get('id'));
  const decision = String(formData.get('decision')); // approved | revision
  const feedback = String(formData.get('feedback') || '').trim();

  const report = getReport(id);
  if (!report) throw new Error('보고서를 찾을 수 없습니다.');
  if (!['approved', 'revision'].includes(decision)) return;

  db.prepare(
    `UPDATE reports SET status = ?, feedback = ?, reviewed_at = datetime('now') WHERE id = ?`
  ).run(decision, feedback, id);

  logActivity(admin.id, `report.${decision}`, 'report', id, report.title);

  if (decision === 'approved') {
    // 진도보고 승인 → 과제 진행률 반영
    if (report.kind === 'progress' && report.progress != null) {
      db.prepare('UPDATE projects SET progress = ? WHERE id = ?').run(
        Math.max(0, Math.min(100, report.progress)),
        report.project_id
      );
    }
    // 최종보고 승인 → 과제 완료 (마무리)
    if (report.kind === 'final') {
      db.prepare(
        `UPDATE projects SET status = 'completed', progress = 100,
                ended_at = COALESCE(ended_at, date('now')) WHERE id = ?`
      ).run(report.project_id);
      logActivity(admin.id, 'project.completed', 'project', report.project_id, '최종보고 승인 → 과제 완료');
    }
  }

  revalidatePath('/admin/reports');
  revalidatePath(`/admin/projects/${report.project_id}`);
  revalidatePath(`/projects/${report.project_id}`);
}
