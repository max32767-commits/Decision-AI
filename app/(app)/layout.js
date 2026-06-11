import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import Sidebar from './Sidebar';
import { logoutAction } from '../actions/auth';

export default async function AppLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <div className="shell">
      <Sidebar role={user.role} user={user} />
      <div className="main">
        <div className="topbar">
          <div className="role-pill">
            {user.role === 'admin' ? '🛡️ 관리자 모드' : '🔬 연구자 모드'}
            {' · '}
            {user.organization || '소속 미입력'}
          </div>
          <form action={logoutAction}>
            <button className="btn ghost sm" type="submit">로그아웃</button>
          </form>
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
