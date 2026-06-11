import Link from 'next/link';
import { allCalls } from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Empty } from '../../ui';

export default async function AdminCallsPage() {
  const calls = allCalls();
  return (
    <>
      <div className="flex-between">
        <h1>📢 공모 관리</h1>
        <Link href="/admin/calls/new" className="btn">+ 새 공모 등록</Link>
      </div>
      <p className="muted mb">연구과제 공모를 등록하고 접수 상태를 관리합니다.</p>

      <div className="card flush">
        {calls.length === 0 ? (
          <Empty>등록된 공모가 없습니다. 새 공모를 등록하세요.</Empty>
        ) : (
          <table>
            <thead>
              <tr>
                <th>공모번호</th><th>공모명</th><th>분야</th><th>예산</th>
                <th>마감</th><th>신청</th><th>선정</th><th>상태</th><th></th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c) => (
                <tr key={c.id}>
                  <td className="small muted">{c.code}</td>
                  <td><Link href={`/admin/calls/${c.id}`}><strong>{c.title}</strong></Link></td>
                  <td>{c.field || '-'}</td>
                  <td>{shortWon(c.total_budget)}</td>
                  <td>{fmtDate(c.closes_at)}</td>
                  <td>{c.application_count}</td>
                  <td>{c.selected_count}</td>
                  <td><Badge kind="call" status={c.status} /></td>
                  <td className="right"><Link href={`/admin/calls/${c.id}`} className="btn ghost sm">관리</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
