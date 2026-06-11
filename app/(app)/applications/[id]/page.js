import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { getApplication } from '@/lib/data';
import { db } from '@/lib/db';
import { won, fmtDate } from '@/lib/labels';
import { Badge, StageBar } from '../../ui';

const STAGE_BY_STATUS = { submitted: 1, reviewing: 1, rejected: 1, selected: 2 };

export default async function ApplicationDetailPage({ params }) {
  const { id } = await params;
  const app = getApplication(id);
  if (!app) notFound();

  const user = await getCurrentUser();
  if (user.role !== 'admin' && app.applicant_id !== user.id) redirect('/applications');

  const project = db.prepare('SELECT id, code FROM projects WHERE application_id = ?').get(app.id);

  return (
    <>
      <Link href="/applications" className="small">← 내 신청과제</Link>
      <div className="flex-between mt">
        <h1>{app.title}</h1>
        <Badge kind="application" status={app.status} />
      </div>
      <p className="muted">{app.call_code} · {app.call_title}</p>

      <div className="card">
        <StageBar current={STAGE_BY_STATUS[app.status] ?? 1} />
      </div>

      <div className="grid cols-2">
        <div className="card">
          <h2>신청 내용</h2>
          <h3>연구 요약</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{app.summary || '-'}</p>
          <h3>연구 계획</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{app.plan || '-'}</p>
          <table className="mt">
            <tbody>
              <tr><th>신청 예산</th><td>{won(app.requested_budget)}</td></tr>
              <tr><th>신청일</th><td>{fmtDate(app.created_at)}</td></tr>
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>심사 결과</h2>
          {app.status === 'submitted' || app.status === 'reviewing' ? (
            <div className="alert info">심사가 진행 중입니다. 결과를 기다려 주세요.</div>
          ) : (
            <>
              <table>
                <tbody>
                  <tr><th>결과</th><td><Badge kind="application" status={app.status} /></td></tr>
                  {app.score != null && <tr><th>평가점수</th><td>{app.score}점</td></tr>}
                  <tr><th>심사일</th><td>{fmtDate(app.reviewed_at)}</td></tr>
                </tbody>
              </table>
              {app.review_comment && (
                <>
                  <h3 className="mt">심사 의견</h3>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{app.review_comment}</p>
                </>
              )}
              {app.status === 'selected' && project && (
                <div className="alert info mt">
                  🎉 선정되었습니다! 과제({project.code})가 개설되었습니다.{' '}
                  <Link href={`/projects/${project.id}`}>수행과제로 이동 →</Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
