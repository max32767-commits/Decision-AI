'use server';

import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { hashPassword, verifyPassword } from '@/lib/password';
import { createSession, destroySession } from '@/lib/session';

export async function loginAction(prevState, formData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  if (!email || !password) return { error: '이메일과 비밀번호를 입력하세요.' };

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: '이메일 또는 비밀번호가 올바르지 않습니다.' };
  }
  await createSession(user.id);
  redirect('/dashboard');
}

export async function registerAction(prevState, formData) {
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');
  const organization = String(formData.get('organization') || '').trim();
  const department = String(formData.get('department') || '').trim();

  if (!name || !email || !password) return { error: '필수 항목을 모두 입력하세요.' };
  if (password.length < 6) return { error: '비밀번호는 6자 이상이어야 합니다.' };

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return { error: '이미 등록된 이메일입니다.' };

  const info = db
    .prepare(
      `INSERT INTO users (email, password_hash, name, role, organization, department)
       VALUES (?, ?, ?, 'user', ?, ?)`
    )
    .run(email, hashPassword(password), name, organization, department);

  await createSession(Number(info.lastInsertRowid));
  redirect('/dashboard');
}

export async function logoutAction() {
  await destroySession();
  redirect('/login');
}
