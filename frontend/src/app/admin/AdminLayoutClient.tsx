"use client";

import Link from "next/link";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import AdminSidebar from "@/components/admin/AdminSidebar";
import "@/styles/admin.css";

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const { loading, forbidden } = useRequireAdmin();

  if (loading) {
    return (
      <div className="admin-loading">
        <p>Đang tải...</p>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="admin-forbidden">
        <h1>Không có quyền truy cập</h1>
        <p>Trang này chỉ dành cho quản trị viên.</p>
        <Link href="/">Về trang chủ</Link>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <AdminSidebar />
      <main className="admin-main">{children}</main>
    </div>
  );
}
