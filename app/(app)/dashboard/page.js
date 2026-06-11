import Link from 'next/link';
import { getCurrentUser } from '@/lib/session';
import { db } from '@/lib/db';
import {
  openCalls,
  applicationsByUser,
  projectsByUser,
  recentActivities,
} from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Progress, Empty } from '../ui';

export default async function DashboardPage() {
  const user = await getCurrentUser();
  return user.role === 'admin' ? <AdminDashboard /> : <UserDashboard user={user} />;
}

function Stat({ n, l }) {
  return (
    <div className="stat">
      <div className="n">{n}</div>
      <div className="l">{l}</div>
    </div>
  );
}

// ---------------- 연구자 대시보드 ----------------
async function UserDashboard({ user }) {
  const calls = openCalls();
  const apps = applicationsByUser(user.id);
  const projects = projectsByUser(user.id);
  const activeProjects = projects.filter((p) => p.status === 'active');

  return (
    <>
      <h1>안녕하세요, {user.name} 연구자님 👋</h1>
      <p className="muted mb">진행 중인 공모와 내 과제 현황을 확인하세요.</p>

      <div className="grid cols-4 mb">
        <Stat n={calls.length} l="진행 중인 공모" />
        <Stat n={apps.length} l="내 신청과제" />
        <Stat n={apps.filter((a) => a.status === 'selected').length} l="선정 과제" />
        <Stat n={activeProjects.length} l="수행 중 과제" />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <div className="flex-between mb">
            <h2>📢 모집 중인 공모</h2>
            <Link href="/calls" className="small">전체보기 →</Link>
          </div>
          {calls.length === 0 ? (
            <Empty>현재 모집 중인 공모가 없습니다.</Empty>
          ) : (
            calls.slice(0, 4).map((c) => (
              <div key={c.id} className="flex-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div>
                  <Link href={`/calls/${c.id}`}><strong>{c.title}</strong></Link>
                  <div className="small muted">~{fmtDate(c.closes_at)} 마감 · 예산 {shortWon(c.total_budget)}</div>
                </div>
                <Badge kind="call" status={c.status} />
              </div>
            ))
          )}
        </div>

        <div className="card">
          <div className="flex-between mb">
            <h2>🔬 내 수행 과제</h2>
            <Link href="/projects" className="small">전체보기 →</Link>
          </div>
          {projects.length === 0 ? (
            <Empty>수행 중인 과제가 없습니다.</Empty>
          ) : (
            projects.slice(0, 4).map((p) => (
              <div key={p.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <div className="flex-between">
                  <Link href={`/projects/${p.id}`}><strong>{p.title}</strong></Link>
                  <Badge kind="project" status={p.status} />
                </div>
                <div className="small muted" style={{ margin: '4px 0' }}>{p.code} · 진행률 {p.progress}%</div>
                <Progress value={p.progress} />
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}

// ---------------- 관리자 대시보드 ----------------
async function AdminDashboard() {
  const one = (sql, ...args) => db.prepare(sql).get(...args).n;
  const stats = {
    openCalls: one(`SELECT COUNT(*) n FROM calls WHERE status='open'`),
    pendingApps: one(`SELECT COUNT(*) n FROM applications WHERE status IN ('submitted','reviewing')`),
    activeProjects: one(`SELECT COUNT(*) n FROM projects WHERE status='active'`),
    pendingReports: one(`SELECT COUNT(*) n FROM reports WHERE status='submitted'`),
  };
  const budget = db
    .prepare(`SELECT COALESCE(SUM(budget),0) AS total FROM projects WHERE status IN ('active','completed')`)
    .get().total;
  const activities = recentActivities(10);
  const funnel = {
    calls: one(`SELECT COUNT(*) n FROM calls`),
    apps: one(`SELECT COUNT(*) n FROM applications`),
    selected: one(`SELECT COUNT(*) n FROM applications WHERE status='selected'`),
    completed: one(`SELECT COUNT(*) n FROM projects WHERE status='completed'`),
  };

  return (
    <>
      <h1>관리자 대시보드 🛡️</h1>
      <p className="muted mb">연구과제 생애주기 전반의 처리 현황입니다.</p>

      <div className="grid cols-4 mb">
        <Stat n={stats.openCalls} l="진행 중 공모" />
        <Stat n={stats.pendingApps} l="심사 대기 신청" />
        <Stat n={stats.activeProjects} l="수행 중 과제" />
        <Stat n={stats.pendingReports} l="검토 대기 보고서" />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h2>📊 생애주기 현황</h2>
          <div className="grid cols-4" style={{ textAlign: 'center', marginTop: 12 }}>
            <div><div className="n" style={{ fontSize: 24, fontWeight: 700 }}>{funnel.calls}</div><div className="small muted">공모</div></div>
            <div><div className="n" style={{ fontSize: 24, fontWeight: 700 }}>{funnel.apps}</div><div className="small muted">신청</div></div>
            <div><div className="n" style={{ fontSize: 24, fontWeight: 700 }}>{funnel.selected}</div><div className="small muted">선정</div></div>
            <div><div className="n" style={{ fontSize: 24, fontWeight: 700 }}>{funnel.completed}</div><div className="small muted">완료</div></div>
          </div>
          <div className="mt small muted">관리 예산 총액 · <strong>{shortWon(budget)}</strong></div>
          <div className="actions mt">
            <Link href="/admin/applications" className="btn sm">신청 심사하기</Link>
            <Link href="/admin/reports" className="btn ghost sm">보고서 검토</Link>
          </div>
        </div>

        <div className="card">
          <h2>🕑 최근 활동</h2>
          {activities.length === 0 ? (
            <Empty>활동 내역이 없습니다.</Empty>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {activities.map((a) => (
                <li key={a.id} className="small" style={{ padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                  <span className="tag">{a.action}</span>{' '}
                  {a.detail || a.entity}
                  <span className="muted"> · {a.actor_name || '시스템'} · {fmtDate(a.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
