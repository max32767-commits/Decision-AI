'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { logActivity, getProject } from '@/lib/data';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('권한이 없습니다.');
  return user;
}

// 관리자: 과제 진행률/상태 갱신 (관리 단계)
export async function updateProjectAction(formData) {
  const admin = await requireAdmin();
  const id = Number(formData.get('id'));
  const project = getProject(id);
  if (!project) throw new Error('과제를 찾을 수 없습니다.');

  const progress = Math.max(0, Math.min(100, Number(formData.get('progress') ?? project.progress)));
  const status = String(formData.get('status') || project.status);
  if (!['active', 'completed', 'suspended'].includes(status)) return;

  const ended = status === 'completed' ? `, ended_at = COALESCE(ended_at, date('now'))` : '';
  db.prepare(
    `UPDATE projects SET progress = ?, status = ?${ended} WHERE id = ?`
  ).run(status === 'completed' ? 100 : progress, status, id);

  logActivity(admin.id, `project.${status}`, 'project', id, `진행률 ${status === 'completed' ? 100 : progress}%`);
  revalidatePath('/admin/projects');
  revalidatePath(`/admin/projects/${id}`);
  revalidatePath(`/projects/${id}`);
}
