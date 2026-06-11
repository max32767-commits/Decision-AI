import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { getCall, hasApplied } from '@/lib/data';
import { shortWon, won, fmtDate } from '@/lib/labels';
import { Badge, StageBar } from '../../ui';
import ApplyForm from './ApplyForm';

export default async function CallDetailPage({ params }) {
  const { id } = await params;
  const call = getCall(id);
  if (!call) notFound();
  const user = await getCurrentUser();
  const applied = hasApplied(call.id, user.id);

  return (
    <>
      <Link href="/calls" className="small">← 공모 목록</Link>
      <div className="flex-between mt">
        <h1>{call.title}</h1>
        <Badge kind="call" status={call.status} />
      </div>
      <p className="muted">{call.code} · {call.field || '분야 미지정'}</p>

      <div className="card">
        <StageBar current={0} />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h2>공모 개요</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{call.description || '상세 설명이 없습니다.'}</p>
        </div>
        <div className="card">
          <h2>지원 정보</h2>
          <table>
            <tbody>
              <tr><th>총 예산</th><td>{won(call.total_budget)}</td></tr>
              <tr><th>선정 과제수</th><td>{call.max_projects}개 이내</td></tr>
              <tr><th>접수 기간</th><td>{fmtDate(call.opens_at)} ~ {fmtDate(call.closes_at)}</td></tr>
              <tr><th>수행 기간</th><td>{fmtDate(call.starts_at)} ~ {fmtDate(call.ends_at)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>📝 과제 신청</h2>
        {call.status !== 'open' ? (
          <div className="alert info">현재 접수 중이 아닌 공모입니다.</div>
        ) : applied ? (
          <div className="alert info">
            이미 이 공모에 신청하셨습니다. <Link href="/applications">내 신청과제에서 확인 →</Link>
          </div>
        ) : (
          <ApplyForm callId={call.id} budgetCap={call.total_budget} />
        )}
      </div>
    </>
  );
}
