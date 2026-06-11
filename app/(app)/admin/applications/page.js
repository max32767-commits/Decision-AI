import Link from 'next/link';
import { allApplications } from '@/lib/data';
import { shortWon, fmtDate, APPLICATION_STATUS } from '@/lib/labels';
import { Badge, Empty } from '../../ui';

export default async function AdminApplicationsPage({ searchParams }) {
  const sp = await searchParams;
  const filter = sp?.status;
  const apps = allApplications(filter);

  const tabs = [['', '전체'], ['submitted', '접수'], ['reviewing', '심사중'], ['selected', '선정'], ['rejected', '미선정']];

  return (
    <>
      <h1>🗳️ 신청 심사</h1>
      <p className="muted mb">신청 과제를 심사하여 선정/미선정을 결정합니다. 선정 시 과제가 자동 개설됩니다.</p>

      <div className="actions mb">
        {tabs.map(([val, label]) => (
          <Link
            key={val}
            href={val ? `/admin/applications?status=${val}` : '/admin/applications'}
            className={`btn sm ${(filter || '') === val ? '' : 'ghost'}`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="card flush">
        {apps.length === 0 ? (
          <Empty>해당하는 신청이 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>과제명</th><th>신청자</th><th>공모</th><th>신청예산</th><th>신청일</th><th>상태</th><th></th></tr>
            </thead>
            <tbody>
              {apps.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/admin/applications/${a.id}`}><strong>{a.title}</strong></Link></td>
                  <td>{a.applicant_name}<div className="small muted">{a.applicant_org || '-'}</div></td>
                  <td className="small">{a.call_title}</td>
                  <td>{shortWon(a.requested_budget)}</td>
                  <td className="small">{fmtDate(a.created_at)}</td>
                  <td><Badge kind="application" status={a.status} /></td>
                  <td className="right"><Link href={`/admin/applications/${a.id}`} className="btn sm">심사</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
