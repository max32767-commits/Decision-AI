'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { logActivity } from '@/lib/data';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('권한이 없습니다.');
  return user;
}

function nextCallCode() {
  const year = new Date().getFullYear();
  const { n } = db
    .prepare(`SELECT COUNT(*) AS n FROM calls WHERE code LIKE ?`)
    .get(`CALL-${year}-%`);
  return `CALL-${year}-${String(n + 1).padStart(3, '0')}`;
}

export async function createCallAction(prevState, formData) {
  const admin = await requireAdmin();
  const get = (k) => String(formData.get(k) || '').trim();

  const title = get('title');
  if (!title) return { error: '공모명을 입력하세요.' };

  const info = db
    .prepare(
      `INSERT INTO calls (code, title, field, description, total_budget, max_projects,
                          opens_at, closes_at, starts_at, ends_at, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`
    )
    .run(
      nextCallCode(),
      title,
      get('field'),
      get('description'),
      Number(formData.get('total_budget') || 0),
      Number(formData.get('max_projects') || 1),
      get('opens_at') || null,
      get('closes_at') || null,
      get('starts_at') || null,
      get('ends_at') || null,
      admin.id
    );

  logActivity(admin.id, 'call.create', 'call', Number(info.lastInsertRowid), title);
  redirect(`/admin/calls/${info.lastInsertRowid}`);
}

export async function setCallStatusAction(formData) {
  const admin = await requireAdmin();
  const id = Number(formData.get('id'));
  const status = String(formData.get('status'));
  if (!['draft', 'open', 'closed'].includes(status)) return;

  db.prepare('UPDATE calls SET status = ? WHERE id = ?').run(status, id);
  logActivity(admin.id, `call.${status}`, 'call', id, `상태 변경: ${status}`);
  revalidatePath('/admin/calls');
  revalidatePath(`/admin/calls/${id}`);
}
