import Link from 'next/link';
import { allProjects } from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Progress, Empty } from '../../ui';

export default async function AdminProjectsPage() {
  const projects = allProjects();
  return (
    <>
      <h1>🔬 과제 관리</h1>
      <p className="muted mb">선정되어 수행 중인 전체 과제의 진행 상황을 관리합니다.</p>

      <div className="card flush">
        {projects.length === 0 ? (
          <Empty>수행 중인 과제가 없습니다. 신청 심사에서 과제를 선정하세요.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>과제번호</th><th>과제명</th><th>연구책임자</th><th>예산</th><th>진행률</th><th>종료일</th><th>상태</th><th></th></tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td className="small muted">{p.code}</td>
                  <td><Link href={`/admin/projects/${p.id}`}><strong>{p.title}</strong></Link></td>
                  <td>{p.pi_name}<div className="small muted">{p.pi_org || '-'}</div></td>
                  <td>{shortWon(p.budget)}</td>
                  <td style={{ minWidth: 120 }}>
                    <Progress value={p.progress} />
                    <div className="small muted">{p.progress}%</div>
                  </td>
                  <td className="small">{fmtDate(p.ended_at)}</td>
                  <td><Badge kind="project" status={p.status} /></td>
                  <td className="right"><Link href={`/admin/projects/${p.id}`} className="btn ghost sm">관리</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
