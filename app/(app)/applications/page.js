import Link from 'next/link';
import { getCurrentUser } from '@/lib/session';
import { applicationsByUser } from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Empty } from '../ui';

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  const apps = applicationsByUser(user.id);

  return (
    <>
      <h1>📝 내 신청과제</h1>
      <p className="muted mb">신청한 과제의 심사 진행 상황입니다.</p>

      <div className="card flush">
        {apps.length === 0 ? (
          <Empty>아직 신청한 과제가 없습니다. <Link href="/calls">공모 보러가기 →</Link></Empty>
        ) : (
          <table>
            <thead>
              <tr>
                <th>과제명</th>
                <th>공모</th>
                <th>신청예산</th>
                <th>신청일</th>
                <th>상태</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/applications/${a.id}`}><strong>{a.title}</strong></Link></td>
                  <td className="small">{a.call_title}</td>
                  <td>{shortWon(a.requested_budget)}</td>
                  <td>{fmtDate(a.created_at)}</td>
                  <td><Badge kind="application" status={a.status} /></td>
                  <td className="right"><Link href={`/applications/${a.id}`} className="btn ghost sm">상세</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
