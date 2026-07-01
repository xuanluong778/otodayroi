"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "📊" },
  { href: "/admin/users", label: "Quản lý user", icon: "👥" },
  { href: "/admin/listings/pending", label: "Tin chờ duyệt", icon: "⏳" },
  { href: "/admin/listings", label: "Tất cả tin xe", icon: "🚗" },
  { href: "/admin/salons", label: "Salon xác minh", icon: "🏢" },
  { href: "/admin/packages", label: "Gói dịch vụ", icon: "💳" },
  { href: "/admin/payments", label: "Thanh toán", icon: "💰" },
  { href: "/admin/logs", label: "Báo cáo / log", icon: "📋" },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand">
        <Link href="/">Ôtô Đây Rồi</Link>
        <span>Admin</span>
      </div>
      <nav className="admin-sidebar__nav">
        {NAV.map((item) => {
          const active =
            item.href === "/admin/listings"
              ? pathname === "/admin/listings"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-sidebar__link${active ? " is-active" : ""}`}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Link href="/" className="admin-sidebar__back">
        ← Về website
      </Link>
    </aside>
  );
}
