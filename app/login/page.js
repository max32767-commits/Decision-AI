'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { loginAction } from '../actions/auth';

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>연구과제 통합관리시스템</h1>
        <p className="sub">공모 · 선정 · 관리 · 마무리를 하나의 프로세스로</p>

        {state?.error && <div className="alert error">{state.error}</div>}

        <form action={action}>
          <label className="field">
            <span>이메일</span>
            <input type="email" name="email" autoComplete="email" placeholder="name@institute.kr" required />
          </label>
          <label className="field">
            <span>비밀번호</span>
            <input type="password" name="password" autoComplete="current-password" required />
          </label>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <div className="switch">
          계정이 없으신가요? <Link href="/register">연구자 회원가입</Link>
        </div>

        <div className="demo-hint">
          <strong>데모 계정</strong>
          <br />
          관리자 · <code>admin@lab.kr</code> / <code>admin1234</code>
          <br />
          연구자 · <code>hong@univ.kr</code> / <code>user1234</code>
        </div>
      </div>
    </div>
  );
}
