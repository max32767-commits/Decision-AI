import Link from 'next/link';
import { openCalls } from '@/lib/data';
import { shortWon, fmtDate } from '@/lib/labels';
import { Badge, Empty } from '../ui';

export default async function CallsPage() {
  const calls = openCalls();
  return (
    <>
      <h1>📢 공모과제</h1>
      <p className="muted mb">현재 신청 가능한 연구과제 공모 목록입니다.</p>

      <div className="card flush">
        {calls.length === 0 ? (
          <Empty>현재 모집 중인 공모가 없습니다.</Empty>
        ) : (
          <table>
            <thead>
              <tr>
                <th>공모번호</th>
                <th>공모명</th>
                <th>분야</th>
                <th>총예산</th>
                <th>접수마감</th>
                <th>신청</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {calls.map((c) => (
                <tr key={c.id}>
                  <td className="small muted">{c.code}</td>
                  <td><Link href={`/calls/${c.id}`}><strong>{c.title}</strong></Link></td>
                  <td>{c.field || '-'}</td>
                  <td>{shortWon(c.total_budget)}</td>
                  <td>{fmtDate(c.closes_at)}</td>
                  <td>{c.application_count}건</td>
                  <td className="right"><Link href={`/calls/${c.id}`} className="btn sm">상세/신청</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
