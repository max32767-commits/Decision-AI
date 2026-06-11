'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { createCallAction } from '../../../../actions/calls';

export default function NewCallPage() {
  const [state, action, pending] = useActionState(createCallAction, {});
  return (
    <>
      <Link href="/admin/calls" className="small">← 공모 관리</Link>
      <h1 className="mt">새 공모 등록</h1>
      <p className="muted mb">등록 후 &lsquo;준비중&rsquo; 상태로 생성되며, 상세 화면에서 공개할 수 있습니다.</p>

      <div className="card" style={{ maxWidth: 720 }}>
        <form action={action}>
          {state?.error && <div className="alert error">{state.error}</div>}

          <label className="field">
            <span>공모명 *</span>
            <input type="text" name="title" required placeholder="2026년 ○○ 연구지원사업" />
          </label>
          <label className="field">
            <span>연구 분야</span>
            <input type="text" name="field" placeholder="AI/데이터, 바이오, 소재 등" />
          </label>
          <label className="field">
            <span>공모 개요</span>
            <textarea name="description" placeholder="지원 목적, 자격 요건, 평가 기준 등" />
          </label>

          <div className="row">
            <label className="field">
              <span>총 예산 (원)</span>
              <input type="number" name="total_budget" min="0" step="10000000" defaultValue={0} />
            </label>
            <label className="field">
              <span>선정 과제 수</span>
              <input type="number" name="max_projects" min="1" defaultValue={1} />
            </label>
          </div>

          <div className="row">
            <label className="field">
              <span>접수 시작일</span>
              <input type="date" name="opens_at" />
            </label>
            <label className="field">
              <span>접수 마감일</span>
              <input type="date" name="closes_at" />
            </label>
          </div>
          <div className="row">
            <label className="field">
              <span>수행 시작일</span>
              <input type="date" name="starts_at" />
            </label>
            <label className="field">
              <span>수행 종료일</span>
              <input type="date" name="ends_at" />
            </label>
          </div>

          <button className="btn" type="submit" disabled={pending}>
            {pending ? '등록 중…' : '공모 등록'}
          </button>
        </form>
      </div>
    </>
  );
}
