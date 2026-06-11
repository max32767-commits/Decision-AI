import Link from 'next/link';
import { getCurrentUser } from '@/lib/session';
import { projectsByUser } from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Progress, Empty } from '../ui';

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  const projects = projectsByUser(user.id);

  return (
    <>
      <h1>🔬 내 수행과제</h1>
      <p className="muted mb">선정되어 수행 중인 연구과제입니다.</p>

      {projects.length === 0 ? (
        <div className="card"><Empty>수행 중인 과제가 없습니다.</Empty></div>
      ) : (
        <div className="grid cols-2">
          {projects.map((p) => (
            <div key={p.id} className="card">
              <div className="flex-between">
                <Link href={`/projects/${p.id}`}><strong>{p.title}</strong></Link>
                <Badge kind="project" status={p.status} />
              </div>
              <div className="small muted" style={{ margin: '4px 0 10px' }}>
                {p.code} · 예산 {shortWon(p.budget)} · ~{fmtDate(p.ended_at)}
              </div>
              <Progress value={p.progress} />
              <div className="small muted mt">진행률 {p.progress}%</div>
              <div className="actions mt">
                <Link href={`/projects/${p.id}`} className="btn sm">과제 관리</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
