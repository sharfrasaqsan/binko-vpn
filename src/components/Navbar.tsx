"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  User as UserIcon,
  X,
} from "lucide-react";
import BinkoLogo from "@/components/BinkoLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";

const PUBLIC_LINKS = [
  { label: "Home", href: "/" },
  { label: "Plans", href: "/pricing" },
  { label: "Setup Guide", href: "/guide" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, loading, isAdmin, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close menus on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close user dropdown on outside click
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleLogout = async () => {
    setDrawerOpen(false);
    setMenuOpen(false);
    await logout();
    router.push("/");
  };

  const navLinks = [
    ...PUBLIC_LINKS,
    ...(!loading && user && !isAdmin ? [{ label: "Dashboard", href: "/dashboard" }] : []),
    ...(!loading && isAdmin ? [{ label: "Admin", href: "/admin" }] : []),
  ];

  const firstName =
    profile?.displayName?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Account";

  return (
    <>
      <header className="sticky top-0 z-50 h-[68px] w-full border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Logo + Desktop Status Pill */}
          <div className="flex items-center gap-3.5">
            <Link href="/" className="inline-flex items-center">
              <BinkoLogo size={30} withWordmark showVpnBadge />
            </Link>

            <div className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 lg:inline-flex">
              <span className="pulse-dot" />
              <span className="font-mono-num text-[11px] font-semibold tracking-[0.06em] text-[var(--text-muted)]">
                SG-NODE ONLINE
              </span>
            </div>
          </div>

          {/* Center: Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    isActive
                      ? "border-[var(--accent)]/35 bg-[var(--accent)]/10 font-semibold text-[var(--accent)]"
                      : "border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Theme Toggle + Auth / CTA */}
          <div className="hidden items-center gap-2.5 md:flex">
            <ThemeToggle />

            {!loading && user ? (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
                >
                  <UserIcon className="h-4 w-4 text-[var(--accent)]" />
                  <span>{firstName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
                  >
                    <div className="border-b border-[var(--border-subtle)] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {profile?.displayName || firstName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-muted)]">
                        {user.email}
                      </p>
                    </div>

                    {!isAdmin && (
                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        role="menuitem"
                        className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-inset)]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[var(--accent)]" />
                        <span>Dashboard</span>
                      </Link>
                    )}

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-inset)]"
                      >
                        <Shield className="h-4 w-4 text-[var(--accent)]" />
                        <span>Admin Console</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={handleLogout}
                      role="menuitem"
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-[var(--danger)] transition-colors hover:bg-[var(--bg-inset)]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-[38px] items-center rounded-lg px-3.5 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                >
                  Login
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-[38px] items-center rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-[#041F15] transition-colors hover:bg-[var(--accent-hover)] dark:text-[#041F15] text-white"
                >
                  Get VPN
                </Link>
              </>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle />
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 flex w-72 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            <div className="flex h-[68px] items-center justify-between border-b border-[var(--border-subtle)] px-5">
              <BinkoLogo size={28} withWordmark />
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-4">
              {navLinks.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "block rounded-lg border px-3.5 py-2.5 text-sm transition-colors",
                      isActive
                        ? "border-[var(--accent)]/35 bg-[var(--accent)]/10 font-semibold text-[var(--accent)]"
                        : "border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2.5 border-t border-[var(--border-subtle)] p-4">
              {!loading && user ? (
                <>
                  <Link
                    href={isAdmin ? "/admin" : "/dashboard"}
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#041F15]"
                  >
                    {isAdmin ? (
                      <Shield className="h-4 w-4" />
                    ) : (
                      <LayoutDashboard className="h-4 w-4" />
                    )}
                    {isAdmin ? "Admin Console" : "Dashboard"}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/pricing"
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#041F15]"
                  >
                    Get VPN
                  </Link>
                  <Link
                    href="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)]"
                  >
                    Login
                  </Link>
                </>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
