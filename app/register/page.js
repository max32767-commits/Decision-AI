'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { registerAction } from '../actions/auth';

export default function RegisterPage() {
  const [state, action, pending] = useActionState(registerAction, {});
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>연구자 회원가입</h1>
        <p className="sub">연구과제 신청을 위한 연구자 계정을 만듭니다.</p>

        {state?.error && <div className="alert error">{state.error}</div>}

        <form action={action}>
          <label className="field">
            <span>이름 *</span>
            <input type="text" name="name" required />
          </label>
          <label className="field">
            <span>이메일 *</span>
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label className="field">
            <span>비밀번호 * (6자 이상)</span>
            <input type="password" name="password" autoComplete="new-password" required />
          </label>
          <div className="row">
            <label className="field">
              <span>소속기관</span>
              <input type="text" name="organization" placeholder="○○대학교" />
            </label>
            <label className="field">
              <span>학과/부서</span>
              <input type="text" name="department" />
            </label>
          </div>
          <button className="btn" type="submit" disabled={pending}>
            {pending ? '가입 중…' : '가입하고 시작하기'}
          </button>
        </form>

        <div className="switch">
          이미 계정이 있으신가요? <Link href="/login">로그인</Link>
        </div>
      </div>
    </div>
  );
}
