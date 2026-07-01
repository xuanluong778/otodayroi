"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { User } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/cars?condition=used", label: "Ô tô cũ" },
  { href: "/cars?condition=new", label: "Ô tô mới" },
  { href: "/cars", label: "Giá xe ô tô" },
  { href: "#", label: "Tin tức" },
  { href: "#", label: "Danh bạ" },
];

function SearchIcon() {
  return (
    <svg className="home-header__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

export default function HomeHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useBodyScrollLock(menuOpen);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (getToken()) {
      api.me().then(setUser).catch(() => clearToken());
    } else {
      setUser(null);
    }
  }, [pathname]);

  const logout = () => {
    clearToken();
    setUser(null);
    router.push("/");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="home-header">
        <div className="home-header__inner">
          <Link href="/" className="home-header__logo" aria-label="Ôtô Đây Rồi — Trang chủ">
            Ôtô <span>Đây Rồi</span>
          </Link>

          <nav className="home-header__nav" aria-label="Menu chính">
            {NAV_ITEMS.map((item) => (
              <Link key={item.label} href={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="home-header__search">
            <SearchIcon />
            <input type="search" placeholder="Tìm kiếm theo hãng xe, dòng xe" aria-label="Tìm kiếm" />
          </div>

          <div className="home-header__actions">
            <Link href="/cars" className="home-header__icon-btn home-header__search-mobile" aria-label="Tìm xe">
              <SearchIcon />
            </Link>

            <Link href="/favorites" className="home-header__icon-btn" aria-label="Xe đã lưu">
              <HeartIcon />
            </Link>

            <div className="home-header__auth">
              {user ? (
                <>
                  <Link href="/dashboard">Bảng tin</Link>
                  {user.role === "admin" && <Link href="/admin/dashboard">Quản trị</Link>}
                  <span className="home-header__user">{user.full_name}</span>
                  <button type="button" className="home-header__logout" onClick={logout}>
                    Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login">Đăng nhập</Link>
                  <Link href="/register">Đăng ký</Link>
                </>
              )}
              <Link href="/dashboard/listings/new" className="home-header__cta">
                Đăng tin
              </Link>
            </div>

            <button
              type="button"
              className={`home-header__burger${menuOpen ? " is-open" : ""}`}
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <button
          type="button"
          className="home-header__backdrop"
          aria-label="Đóng menu"
          onClick={closeMenu}
        />
      )}

      <nav
        className={`home-header__mobile-menu${menuOpen ? " is-open" : ""}`}
        aria-label="Menu di động"
        aria-hidden={!menuOpen}
      >
        <Link href="/cars" className="home-header__mobile-search" onClick={closeMenu}>
          <SearchIcon />
          Tìm kiếm xe ô tô
        </Link>
        {NAV_ITEMS.map((item) => (
          <Link key={item.label} href={item.href} onClick={closeMenu}>
            {item.label}
          </Link>
        ))}
        <Link href="/favorites" onClick={closeMenu}>
          Xe đã lưu
        </Link>
        {user ? (
          <>
            <Link href="/dashboard" onClick={closeMenu}>Bảng tin</Link>
            <Link href="/dashboard/listings/new" onClick={closeMenu}>Đăng tin mới</Link>
            {user.role === "admin" && (
              <Link href="/admin/dashboard" onClick={closeMenu}>Quản trị</Link>
            )}
            <button type="button" onClick={() => { logout(); closeMenu(); }}>Đăng xuất</button>
          </>
        ) : (
          <>
            <Link href="/login" onClick={closeMenu}>Đăng nhập</Link>
            <Link href="/register" onClick={closeMenu}>Đăng ký</Link>
            <Link href="/dashboard/listings/new" className="home-header__mobile-cta" onClick={closeMenu}>
              Đăng tin
            </Link>
          </>
        )}
      </nav>
    </>
  );
}
