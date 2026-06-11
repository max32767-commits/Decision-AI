import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getApplication } from '@/lib/data';
import { db } from '@/lib/db';
import { won, fmtDate } from '@/lib/labels';
import { Badge, StageBar } from '../../../ui';
import ReviewForm from './ReviewForm';

export default async function AdminApplicationReviewPage({ params }) {
  const { id } = await params;
  const app = getApplication(id);
  if (!app) notFound();
  const project = db.prepare('SELECT id, code FROM projects WHERE application_id = ?').get(app.id);

  return (
    <>
      <Link href="/admin/applications" className="small">← 신청 심사</Link>
      <div className="flex-between mt">
        <h1>{app.title}</h1>
        <Badge kind="application" status={app.status} />
      </div>
      <p className="muted">{app.call_code} · {app.call_title}</p>

      <div className="card"><StageBar current={app.status === 'selected' ? 2 : 1} /></div>

      <div className="grid cols-2">
        <div className="card">
          <h2>신청 내용</h2>
          <table className="mb">
            <tbody>
              <tr><th>신청자</th><td>{app.applicant_name} ({app.applicant_email})</td></tr>
              <tr><th>소속</th><td>{app.applicant_org || '-'}</td></tr>
              <tr><th>신청 예산</th><td>{won(app.requested_budget)}</td></tr>
              <tr><th>신청일</th><td>{fmtDate(app.created_at)}</td></tr>
            </tbody>
          </table>
          <h3>연구 요약</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{app.summary || '-'}</p>
          <h3>연구 계획</h3>
          <p style={{ whiteSpace: 'pre-wrap' }}>{app.plan || '-'}</p>
        </div>

        <div className="card">
          <h2>심사 / 선정</h2>
          {project ? (
            <div className="alert info">
              ✅ 선정 완료 — 과제 {project.code}가 개설되었습니다.{' '}
              <Link href={`/admin/projects/${project.id}`}>과제 관리 →</Link>
            </div>
          ) : (
            <ReviewForm
              id={app.id}
              defaultScore={app.score ?? ''}
              defaultComment={app.review_comment ?? ''}
            />
          )}
        </div>
      </div>
    </>
  );
}
