import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';

export default async function AdminLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin') redirect('/dashboard');
  return children;
}
