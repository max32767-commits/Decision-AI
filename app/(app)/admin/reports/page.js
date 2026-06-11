import Link from 'next/link';
import { pendingReports, allReports } from '@/lib/data';
import { shortWon, fmtDate, REPORT_KIND } from '@/lib/labels';
import { Badge, Empty } from '../../ui';
import { reviewReportAction } from '../../../actions/reports';

export default async function AdminReportsPage() {
  const pending = pendingReports();
  const all = allReports();

  return (
    <>
      <h1>📄 보고서 검토</h1>
      <p className="muted mb">제출된 진도/최종 보고서를 검토합니다. 최종보고 승인 시 과제가 완료 처리됩니다.</p>

      <div className="card">
        <h2>검토 대기 ({pending.length})</h2>
        {pending.length === 0 ? (
          <Empty>검토 대기 중인 보고서가 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>구분</th><th>과제</th><th>보고서</th><th>연구책임자</th><th>집행액</th><th>제출일</th><th>검토</th></tr>
            </thead>
            <tbody>
              {pending.map((r) => (
                <tr key={r.id}>
                  <td><span className="tag">{REPORT_KIND[r.kind]?.label || r.kind}</span></td>
                  <td className="small"><Link href={`/admin/projects/${r.project_id}`}>{r.project_code}</Link><div>{r.project_title}</div></td>
                  <td>{r.title}</td>
                  <td>{r.pi_name}</td>
                  <td>{shortWon(r.budget_used)}</td>
                  <td className="small">{fmtDate(r.created_at)}</td>
                  <td>
                    <form action={reviewReportAction} style={{ display: 'flex', gap: 6, flexDirection: 'column', minWidth: 200 }}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="text" name="feedback" placeholder="검토 의견" className="small" />
                      <div className="actions">
                        <button className="btn sm" type="submit" name="decision" value="approved">승인</button>
                        <button className="btn ghost sm" type="submit" name="decision" value="revision">보완요청</button>
                      </div>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card flush">
        <div style={{ padding: '16px 20px 0' }}><h2>전체 보고서 이력</h2></div>
        {all.length === 0 ? (
          <Empty>보고서 이력이 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr><th>구분</th><th>과제</th><th>보고서</th><th>연구책임자</th><th>제출일</th><th>상태</th><th>의견</th></tr>
            </thead>
            <tbody>
              {all.map((r) => (
                <tr key={r.id}>
                  <td><span className="tag">{REPORT_KIND[r.kind]?.label || r.kind}</span></td>
                  <td className="small"><Link href={`/admin/projects/${r.project_id}`}>{r.project_code}</Link></td>
                  <td>{r.title}</td>
                  <td>{r.pi_name}</td>
                  <td className="small">{fmtDate(r.created_at)}</td>
                  <td><Badge kind="report" status={r.status} /></td>
                  <td className="small muted">{r.feedback || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
