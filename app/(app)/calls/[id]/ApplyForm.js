'use client';

import { useActionState } from 'react';
import { applyAction } from '../../../actions/applications';

export default function ApplyForm({ callId, budgetCap }) {
  const [state, action, pending] = useActionState(applyAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="call_id" value={callId} />
      {state?.error && <div className="alert error">{state.error}</div>}

      <label className="field">
        <span>과제명 *</span>
        <input type="text" name="title" required placeholder="연구 과제 제목" />
      </label>
      <label className="field">
        <span>연구 요약</span>
        <textarea name="summary" placeholder="연구 목표와 핵심 내용을 요약하세요." />
      </label>
      <label className="field">
        <span>연구 계획 (추진 전략 · 일정)</span>
        <textarea name="plan" />
      </label>
      <label className="field">
        <span>신청 예산 (원){budgetCap ? ` · 공모 총예산 ${budgetCap.toLocaleString('ko-KR')}원` : ''}</span>
        <input type="number" name="requested_budget" min="0" step="1000000" defaultValue={0} />
      </label>

      <button className="btn" type="submit" disabled={pending}>
        {pending ? '제출 중…' : '과제 신청서 제출'}
      </button>
    </form>
  );
}
