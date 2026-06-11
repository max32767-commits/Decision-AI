'use client';

import { useActionState } from 'react';
import { submitReportAction } from '../../../actions/reports';

export default function ReportForm({ projectId }) {
  const [state, action, pending] = useActionState(submitReportAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="project_id" value={projectId} />
      {state?.error && <div className="alert error">{state.error}</div>}

      <div className="row">
        <label className="field">
          <span>보고서 구분</span>
          <select name="kind" defaultValue="progress">
            <option value="progress">진도보고</option>
            <option value="final">최종보고 (승인 시 과제 완료)</option>
          </select>
        </label>
        <label className="field">
          <span>보고 기간</span>
          <input type="text" name="period" placeholder="예: 2026 상반기" />
        </label>
      </div>

      <label className="field">
        <span>제목 *</span>
        <input type="text" name="title" required />
      </label>
      <label className="field">
        <span>주요 연구 실적 / 내용</span>
        <textarea name="content" />
      </label>

      <div className="row">
        <label className="field">
          <span>집행 예산 (원)</span>
          <input type="number" name="budget_used" min="0" step="1000000" defaultValue={0} />
        </label>
        <label className="field">
          <span>현재 진행률 (%)</span>
          <input type="number" name="progress" min="0" max="100" step="5" placeholder="0~100" />
        </label>
      </div>

      <button className="btn" type="submit" disabled={pending}>
        {pending ? '제출 중…' : '보고서 제출'}
      </button>
    </form>
  );
}
