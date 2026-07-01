"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type { User } from "@/lib/types";

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const isHome = pathname === "/";

  useEffect(() => {
    if (getToken()) {
      api.me().then(setUser).catch(() => clearToken());
    }
  }, [pathname]);

  const logout = () => {
    clearToken();
    setUser(null);
    router.push("/");
  };

  return (
    <header
      className={
        isHome
          ? "absolute left-0 right-0 top-0 z-50 border-b border-white/10 bg-black/30 backdrop-blur-md"
          : "border-b bg-white shadow-sm"
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link
          href="/"
          className={`text-xl font-bold ${isHome ? "text-amber-400" : "text-blue-700"}`}
        >
          Ôtô Đây Rồi
        </Link>
        <nav className={`flex items-center gap-4 text-sm ${isHome ? "text-white" : ""}`}>
          <Link href="/cars" className={isHome ? "hover:text-amber-300" : "hover:text-blue-600"}>
            Mua xe
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className={isHome ? "hover:text-amber-300" : "hover:text-blue-600"}>
                Dashboard
              </Link>
              {user.role === "admin" && (
                <Link href="/admin/dashboard" className={isHome ? "hover:text-amber-300" : "hover:text-blue-600"}>
                  Admin
                </Link>
              )}
              <span className={isHome ? "text-gray-300" : "text-gray-500"}>{user.full_name}</span>
              <button
                onClick={logout}
                className={isHome ? "text-red-300 hover:underline" : "text-red-600 hover:underline"}
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={isHome ? "hover:text-amber-300" : "hover:text-blue-600"}>
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className={
                  isHome
                    ? "rounded bg-amber-500 px-3 py-1.5 font-medium text-black hover:bg-amber-400"
                    : "rounded bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700"
                }
              >
                Đăng ký
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
