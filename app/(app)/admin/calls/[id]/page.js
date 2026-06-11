import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCall } from '@/lib/data';
import { db } from '@/lib/db';
import { won, fmtDate } from '@/lib/labels';
import { Badge, StageBar, Empty } from '../../../ui';
import { setCallStatusAction } from '../../../../actions/calls';

export default async function AdminCallDetailPage({ params }) {
  const { id } = await params;
  const call = getCall(id);
  if (!call) notFound();

  const apps = db
    .prepare(
      `SELECT a.*, u.name AS applicant_name, u.organization AS applicant_org
         FROM applications a JOIN users u ON u.id = a.applicant_id
        WHERE a.call_id = ? ORDER BY a.id DESC`
    )
    .all(call.id);

  return (
    <>
      <Link href="/admin/calls" className="small">← 공모 관리</Link>
      <div className="flex-between mt">
        <h1>{call.title}</h1>
        <Badge kind="call" status={call.status} />
      </div>
      <p className="muted">{call.code} · {call.field || '분야 미지정'}</p>

      <div className="card"><StageBar current={0} /></div>

      <div className="grid cols-2">
        <div className="card">
          <h2>공모 정보</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{call.description || '-'}</p>
          <table className="mt">
            <tbody>
              <tr><th>총 예산</th><td>{won(call.total_budget)}</td></tr>
              <tr><th>선정 과제수</th><td>{call.max_projects}개</td></tr>
              <tr><th>접수기간</th><td>{fmtDate(call.opens_at)} ~ {fmtDate(call.closes_at)}</td></tr>
              <tr><th>수행기간</th><td>{fmtDate(call.starts_at)} ~ {fmtDate(call.ends_at)}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>접수 상태 관리</h2>
          <p className="muted small">준비중 → 공모중(접수 시작) → 마감(접수 종료)</p>
          <div className="actions mt">
            {call.status !== 'open' && (
              <form action={setCallStatusAction}>
                <input type="hidden" name="id" value={call.id} />
                <input type="hidden" name="status" value="open" />
                <button className="btn" type="submit">공모 공개 (접수 시작)</button>
              </form>
            )}
            {call.status === 'open' && (
              <form action={setCallStatusAction}>
                <input type="hidden" name="id" value={call.id} />
                <input type="hidden" name="status" value="closed" />
                <button className="btn danger" type="submit">접수 마감</button>
              </form>
            )}
            {call.status !== 'draft' && (
              <form action={setCallStatusAction}>
                <input type="hidden" name="id" value={call.id} />
                <input type="hidden" name="status" value="draft" />
                <button className="btn ghost" type="submit">준비중으로 변경</button>
              </form>
            )}
          </div>
          <div className="mt small muted">현재 신청 {apps.length}건</div>
        </div>
      </div>

      <div className="card flush">
        <div style={{ padding: '16px 20px 0' }}><h2>신청 현황</h2></div>
        {apps.length === 0 ? (
          <Empty>접수된 신청이 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>과제명</th><th>신청자</th><th>소속</th><th>신청예산</th><th>상태</th><th></th></tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.applicant_name}</td>
                  <td className="small">{a.applicant_org || '-'}</td>
                  <td>{won(a.requested_budget)}</td>
                  <td><Badge kind="application" status={a.status} /></td>
                  <td className="right"><Link href={`/admin/applications/${a.id}`} className="btn ghost sm">심사</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
