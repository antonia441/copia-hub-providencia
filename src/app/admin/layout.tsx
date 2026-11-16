import { requireAdmin } from '@/lib/auth';
import { AdminNav } from '@/components/AdminNav';

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <div className="space-y-6 py-4">
      <AdminNav />
      {children}
    </div>
  );
}
