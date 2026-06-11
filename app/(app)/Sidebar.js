'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const USER_NAV = [
  { href: '/dashboard', label: '대시보드', icon: '🏠' },
  { href: '/calls', label: '공모과제', icon: '📢' },
  { href: '/applications', label: '내 신청과제', icon: '📝' },
  { href: '/projects', label: '내 수행과제', icon: '🔬' },
];

const ADMIN_NAV = [
  { href: '/dashboard', label: '대시보드', icon: '🏠' },
  { href: '/admin/calls', label: '공모 관리', icon: '📢' },
  { href: '/admin/applications', label: '신청 심사', icon: '🗳️' },
  { href: '/admin/projects', label: '과제 관리', icon: '🔬' },
  { href: '/admin/reports', label: '보고서 검토', icon: '📄' },
];

export default function Sidebar({ role, user }) {
  const pathname = usePathname();
  const nav = role === 'admin' ? ADMIN_NAV : USER_NAV;

  const isActive = (href) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);

  return (
    <aside className="sidebar">
      <div className="brand">
        연구과제 통합관리
        <small>R&amp;D Lifecycle Management</small>
      </div>
      <div className="nav-label">{role === 'admin' ? '관리자 메뉴' : '연구자 메뉴'}</div>
      {nav.map((item) => (
        <Link key={item.href} href={item.href} className={isActive(item.href) ? 'active' : ''}>
          <span>{item.icon}</span>
          {item.label}
        </Link>
      ))}
      <div className="spacer" />
      <div className="userbox">
        <strong>{user.name}</strong>
        {user.email}
      </div>
    </aside>
  );
}
