import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="auth-wrap">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <h1>404</h1>
        <p className="sub">요청하신 페이지를 찾을 수 없습니다.</p>
        <Link href="/dashboard" className="btn">대시보드로 이동</Link>
      </div>
    </div>
  );
}
