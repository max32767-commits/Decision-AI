import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject, reportsByProject } from '@/lib/data';
import { won, shortWon, fmtDate, REPORT_KIND } from '@/lib/labels';
import { Badge, Progress, StageBar, Empty } from '../../../ui';
import { updateProjectAction } from '../../../../actions/projects';
import { reviewReportAction } from '../../../../actions/reports';

export default async function AdminProjectDetailPage({ params }) {
  const { id } = await params;
  const project = getProject(id);
  if (!project) notFound();
  const reports = reportsByProject(project.id);
  const stage = project.status === 'completed' ? 3 : 2;

  return (
    <>
      <Link href="/admin/projects" className="small">← 과제 관리</Link>
      <div className="flex-between mt">
        <h1>{project.title}</h1>
        <Badge kind="project" status={project.status} />
      </div>
      <p className="muted">{project.code} · 연구책임자 {project.pi_name} ({project.pi_org || '소속 미입력'}) · {project.pi_email}</p>

      <div className="card"><StageBar current={stage} /></div>

      <div className="grid cols-2">
        <div className="card">
          <h2>과제 개요</h2>
          <table>
            <tbody>
              <tr><th>공모</th><td>{project.call_title}</td></tr>
              <tr><th>예산</th><td>{won(project.budget)}</td></tr>
              <tr><th>수행기간</th><td>{fmtDate(project.started_at)} ~ {fmtDate(project.ended_at)}</td></tr>
            </tbody>
          </table>
          <div className="mt"><Progress value={project.progress} /></div>
          <div className="small muted mt">진행률 {project.progress}%</div>
        </div>

        <div className="card">
          <h2>과제 진행 관리</h2>
          <form action={updateProjectAction}>
            <input type="hidden" name="id" value={project.id} />
            <label className="field">
              <span>진행률 (%)</span>
              <input type="number" name="progress" min="0" max="100" step="5" defaultValue={project.progress} />
            </label>
            <label className="field">
              <span>과제 상태</span>
              <select name="status" defaultValue={project.status}>
                <option value="active">수행중</option>
                <option value="completed">완료 (마무리)</option>
                <option value="suspended">중단</option>
              </select>
            </label>
            <button className="btn" type="submit">진행상황 저장</button>
          </form>
        </div>
      </div>

      <div className="card flush">
        <div style={{ padding: '16px 20px 0' }}><h2>📄 보고서 검토</h2></div>
        {reports.length === 0 ? (
          <Empty>제출된 보고서가 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>구분</th><th>제목</th><th>기간</th><th>집행액</th><th>제출</th><th>상태</th><th>검토</th></tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td><span className="tag">{REPORT_KIND[r.kind]?.label || r.kind}</span></td>
                  <td>{r.title}<div className="small muted" style={{ whiteSpace: 'pre-wrap', maxWidth: 320 }}>{r.content}</div></td>
                  <td className="small">{r.period || '-'}</td>
                  <td>{shortWon(r.budget_used)}</td>
                  <td className="small">{fmtDate(r.created_at)}</td>
                  <td><Badge kind="report" status={r.status} /></td>
                  <td>
                    {r.status === 'submitted' ? (
                      <form action={reviewReportAction} style={{ display: 'flex', gap: 6, flexDirection: 'column', minWidth: 200 }}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="text" name="feedback" placeholder="검토 의견" className="small" />
                        <div className="actions">
                          <button className="btn sm" type="submit" name="decision" value="approved">승인</button>
                          <button className="btn ghost sm" type="submit" name="decision" value="revision">보완요청</button>
                        </div>
                      </form>
                    ) : (
                      <span className="small muted">{r.feedback || '검토완료'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
