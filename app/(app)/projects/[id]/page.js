import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { getProject, reportsByProject } from '@/lib/data';
import { won, shortWon, fmtDate, REPORT_KIND } from '@/lib/labels';
import { Badge, Progress, StageBar, Empty } from '../../ui';
import ReportForm from './ReportForm';

export default async function ProjectDetailPage({ params }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();

  const user = await getCurrentUser();
  const isOwner = project.pi_id === user.id;
  if (user.role !== 'admin' && !isOwner) redirect('/projects');

  const reports = reportsByProject(project.id);
  const stage = project.status === 'completed' ? 3 : 2; // 관리 or 마무리

  return (
    <>
      <Link href={user.role === 'admin' ? '/admin/projects' : '/projects'} className="small">← 과제 목록</Link>
      <div className="flex-between mt">
        <h1>{project.title}</h1>
        <Badge kind="project" status={project.status} />
      </div>
      <p className="muted">{project.code} · 연구책임자 {project.pi_name} ({project.pi_org || '소속 미입력'})</p>

      <div className="card">
        <StageBar current={stage} />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h2>과제 개요</h2>
          <table>
            <tbody>
              <tr><th>공모</th><td>{project.call_title}</td></tr>
              <tr><th>예산</th><td>{won(project.budget)}</td></tr>
              <tr><th>수행기간</th><td>{fmtDate(project.started_at)} ~ {fmtDate(project.ended_at)}</td></tr>
              <tr><th>진행률</th><td>{project.progress}%</td></tr>
            </tbody>
          </table>
          <div className="mt"><Progress value={project.progress} /></div>
        </div>

        <div className="card">
          <h2>예산 집행 현황</h2>
          {(() => {
            const used = reports.reduce((s, r) => s + (r.status !== 'revision' ? r.budget_used : 0), 0);
            const pct = project.budget ? Math.min(100, Math.round((used / project.budget) * 100)) : 0;
            return (
              <>
                <div className="flex-between small muted mb">
                  <span>집행 {shortWon(used)}</span>
                  <span>예산 {shortWon(project.budget)}</span>
                </div>
                <Progress value={pct} />
                <div className="small muted mt">집행률 {pct}%</div>
              </>
            );
          })()}
        </div>
      </div>

      <div className="card">
        <div className="flex-between mb">
          <h2>📄 보고서</h2>
        </div>
        {reports.length === 0 ? (
          <Empty>제출된 보고서가 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>구분</th><th>제목</th><th>기간</th><th>집행액</th><th>제출일</th><th>상태</th><th>의견</th></tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td><span className="tag">{REPORT_KIND[r.kind]?.label || r.kind}</span></td>
                  <td>{r.title}</td>
                  <td className="small">{r.period || '-'}</td>
                  <td>{shortWon(r.budget_used)}</td>
                  <td className="small">{fmtDate(r.created_at)}</td>
                  <td><Badge kind="report" status={r.status} /></td>
                  <td className="small muted">{r.feedback || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isOwner && project.status === 'active' && (
        <div className="card">
          <h2>보고서 제출</h2>
          <ReportForm projectId={project.id} />
        </div>
      )}
      {project.status === 'completed' && (
        <div className="alert info">✅ 본 과제는 최종보고 승인으로 완료 처리되었습니다.</div>
      )}
    </>
  );
}
