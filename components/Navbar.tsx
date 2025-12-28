"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useTranslations } from "@/components/LanguageProvider";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Icons
const MenuIcon = () => (
  <svg
    className="h-6 w-6"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const CloseIcon = () => (
  <svg
    className="h-6 w-6"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

type NavLink = {
  name: string;
  href?: string;
  onClick?: () => Promise<void> | void;
  badge?: number;
};

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userRegion, setUserRegion] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [adminNotificationCount, setAdminNotificationCount] = useState(0);
  const [userNotificationCount, setUserNotificationCount] = useState(0);

  // Check auth & user role
  // expose reusable auth check so other events (storage, route change) can re-run it
  const checkAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/me", { credentials: "include" });
      const text = await res.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        console.warn("Could not parse /api/me response as JSON:", text);
      }

      // Support both { user } and direct user payload shapes
      const user = data?.user ?? data;

      if (!res.ok) {
        setIsLoggedIn(false);
        setUserRole(null);
        // try local region fallback
        try {
          const r = typeof window !== 'undefined' ? localStorage.getItem('rh_region') : null;
          setUserRegion(r || null);
        } catch (e) {
          setUserRegion(null);
        }
      } else if (user && (user.id || user.email)) {
        setIsLoggedIn(true);
        setUserRole(user.role ?? null);
        setUserRegion(user.region || null);
      } else if (data?.token) {
        setIsLoggedIn(true);
        setUserRole(data.role ?? null);
        setUserRegion(null);
      } else {
        setIsLoggedIn(false);
        setUserRole(null);
        setUserRegion(null);
      }
    } catch (err) {
      console.error("Auth check failed:", err);
      setIsLoggedIn(false);
      setUserRole(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const navRef = useRef<HTMLElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  function getFlagEmoji(code?: string | null) {
    if (!code) return '🌐';
    const map: Record<string, string> = {
      US: '🇺🇸',
      NG: '🇳🇬',
      GH: '🇬🇭',
      GB: '🇬🇧',
      FR: '🇫🇷',
    };
    return map[(code || '').toUpperCase()] || '🌐';
  }

  // publish nav height as a CSS variable so pages can offset themselves
  const setNavVar = () => {
    try {
      const h = navRef.current?.offsetHeight ?? 60;
      document.documentElement.style.setProperty("--nav-height", `${h}px`);
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    setNavVar();
    window.addEventListener("resize", setNavVar);
    return () => window.removeEventListener("resize", setNavVar);
  }, []);

  // update nav height whenever the mobile menu toggles or pathname changes
  useEffect(() => {
    setNavVar();
  }, [isOpen, pathname]);

  // initial check + listeners for storage changes and route navigation
  useEffect(() => {
    checkAuth();

    const onStorage = (e: StorageEvent) => {
      // re-check auth when login state in localStorage changes
      if (!e.key || e.key === "rh_auth") {
        checkAuth();
      }

      // update region when region preference changes in another tab
      if (e.key === "rh_region") {
        try {
          const r = e.newValue ?? (typeof window !== 'undefined' ? localStorage.getItem('rh_region') : null);
          setUserRegion(r || null);
        } catch (err) {
          // ignore
        }
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [checkAuth]);

  // Track viewport size so we can reliably hide mobile-only UI on desktop
  useEffect(() => {
    const setFlag = () => setIsMobile(typeof window !== "undefined" ? window.innerWidth < 768 : false);
    setFlag();
    window.addEventListener("resize", setFlag);
    return () => window.removeEventListener("resize", setFlag);
  }, []);

  // also refresh on route changes (helps when login redirects without full reload)
  useEffect(() => {
    checkAuth();
  }, [pathname, checkAuth]);

  // Fetch admin notification counts when user is ADMIN
  useEffect(() => {
    if (userRole !== "ADMIN") {
      setAdminNotificationCount(0);
      return;
    }

    const fetchAdminCounts = async () => {
      try {
        // Try local API first
        let res = await fetch("/api/admin/notification-counts", {
          credentials: "include",
        });
        
        // If local fails, try production API
        if (!res.ok) {
          const prod = process.env.NEXT_PUBLIC_BASE_URL || "https://rentheavens.com";
          try {
            res = await fetch(`${prod}/api/admin/notification-counts`, {
              credentials: "include",
            });
          } catch (e) {
            // ignore fallback error
          }
        }
        
        if (res && res.ok) {
          const data = await res.json();
          setAdminNotificationCount(data.total || 0);
        }
      } catch (error) {
        console.error("Failed to fetch admin notification counts:", error);
      }
    };

    fetchAdminCounts();
    // Refresh counts every 30 seconds
    const interval = setInterval(fetchAdminCounts, 30000);
    return () => clearInterval(interval);
  }, [userRole]);

  // Fetch user notification counts (messages, notifications) for non-admin users
  useEffect(() => {
    if (!isLoggedIn || userRole === "ADMIN") {
      setUserNotificationCount(0);
      return;
    }

    const fetchUserCounts = async () => {
      try {
        // Fetch unread notifications count
        const notifRes = await fetch("/api/notifications?unreadOnly=true", {
          credentials: "include",
        });
        let unreadNotifs = 0;
        if (notifRes.ok) {
          const notifData = await notifRes.json();
          unreadNotifs = notifData.notifications?.length || 0;
        }

        // Fetch unread messages count from chats
        const chatsRes = await fetch("/api/chats", {
          credentials: "include",
        });
        let unreadMessages = 0;
        if (chatsRes.ok) {
          const chatsData = await chatsRes.json();
          // Count chats with unread messages (simplified - counts chats as having unread if recent)
          unreadMessages = chatsData.unreadCount || 0;
        }

        const total = unreadNotifs + unreadMessages;
        setUserNotificationCount(total);

        // Broadcast badge update so other UI (dashboard sidebar) can update immediately
        try {
          const evt = new CustomEvent("rh:badge-update", {
            detail: { messages: unreadMessages, notifications: unreadNotifs, total },
          });
          window.dispatchEvent(evt);
        } catch (e) {
          // ignore event errors
        }
      } catch (error) {
        console.error("Failed to fetch user notification counts:", error);
      }
    };

    fetchUserCounts();
    // Refresh counts every 30 seconds
    const interval = setInterval(fetchUserCounts, 30000);
    return () => clearInterval(interval);
  }, [isLoggedIn, userRole]);

  // Scroll effect
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        isOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Logout
  const handleLogout = async () => {
    try {
      const res = await fetch("/api/logout", { method: "POST", credentials: "include" });
      if (res.ok) {
        setIsLoggedIn(false);
        setUserRole(null);
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout error:", err);
    }
  };

  // translations
  const { t } = useTranslations();
  const tr = (k: string) => t(k, k);

  // Nav links
  const navLinks: NavLink[] = isLoggedIn
    ? [
        { name: tr("Home"), href: "/" },
        { name: tr("Explore"), href: "/listings" },
        userRole === "ADMIN"
          ? { name: tr("Admin Dashboard"), href: "/admin" }
          : { name: tr("Dashboard"), href: "/dashboard", badge: userNotificationCount },
        { name: tr("Logout"), onClick: handleLogout },
      ]
    : [
        { name: tr("Home"), href: "/" },
        { name: tr("Explore"), href: "/listings" },
        { name: tr("Login"), href: "/auth/login" },
        { name: tr("Signup"), href: "/auth/signup" },
      ];

  if (isLoading) {
    return (
      <nav
        className={`fixed top-0 left-0 w-full z-[9999] transition-all duration-300 ${
          scrolled ? "backdrop-blur-lg shadow-md" : ""
        }`}
        style={{ background: "linear-gradient(135deg, #0077ff 0%, #80ff72 100%)" }}
      >
        <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center text-white">
          <Link href="/" className="font-semibold text-xl tracking-tight">
            Rent Heavens
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <nav
      ref={navRef}
      className={`fixed top-0 left-0 w-full z-[9999] transition-all duration-300 ${
        scrolled ? "backdrop-blur-lg shadow-md" : ""
      }`}
      style={{ background: "linear-gradient(135deg, #0077ff 0%, #80ff72 100%)" }}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center text-white">
        {/* Logo - Left */}
        <Link href="/" className="font-semibold text-xl tracking-tight flex-shrink-0">
          Rent <span className="bg-pink-500 px-1 pb-1 rounded-md">Heavens</span>
        </Link>

        {/* Desktop menu: Center nav links + flag, Right controls */}
        <div className="hidden md:flex flex-1 items-center justify-center">
          {/* Center: Nav links + Flag */}
          <div className="flex items-center gap-6 font-light">
            {navLinks.map((link) =>
              link.href ? (
                <Link
                  key={link.name}
                  href={link.href}
                  className="relative group px-2 py-1 hover:text-gray-200 transition-colors flex items-center gap-1"
                >
                  <span className="flex-1 truncate">{link.name}</span>
                  {link.badge && link.badge > 0 && (
                    <span className="ml-1 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {link.badge > 99 ? "99+" : link.badge}
                    </span>
                  )}
                  <span className="absolute bottom-0 left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
                </Link>
              ) : (
                <button
                  key={link.name}
                  onClick={link.onClick}
                  className="relative group px-2 py-1 text-white hover:text-gray-200 transition-colors"
                >
                  {link.name}
                  <span className="absolute bottom-0 left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
                </button>
              )
            )}

            {/* center only contains nav links on desktop (flag moved to right) */}
          </div>
        </div>

        {/* Desktop: Right side controls */}
        <div className="hidden md:flex items-center gap-4 flex-shrink-0">
          {/* Flag icon - desktop right */}
          {isLoggedIn ? (
            <Link href="/dashboard/settings/language">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center text-sm overflow-hidden">
                {userRegion ? (
                  <img
                    src={`https://flagcdn.com/w40/${(userRegion || 'us').toLowerCase()}.png`}
                    alt={userRegion}
                    className="h-6 w-6 object-cover rounded-full"
                    onError={(e) => {
                      const el = e.currentTarget as HTMLImageElement;
                      el.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="select-none">{getFlagEmoji(userRegion)}</span>
                )}
              </div>
            </Link>
          ) : null}
          {/* Admin notification hamburger */}
          {isLoggedIn && userRole === "ADMIN" && (
            <button
              aria-label="Admin notifications"
              onClick={() => router.push("/admin")}
              className="relative flex items-center justify-center h-9 w-9 rounded-md border border-white/30 bg-white/10 hover:bg-white/20 transition-colors"
            >
              <MenuIcon />
              {adminNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {adminNotificationCount > 99 ? "99+" : adminNotificationCount}
                </span>
              )}
            </button>
          )}

          {/* Become A Host button */}
          {isLoggedIn && userRole !== "ADMIN" && userRole !== "LANDLORD" && (
            <Link
              href="/dashboard/applications"
              className="px-4 py-2 rounded-md font-medium"
              style={{ background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)" }}
            >
              Become A Host
            </Link>
          )}
        </div>

        {/* Mobile: Flag icon */}
        <div className="md:hidden ml-auto mr-3">
          {isLoggedIn ? (
            <Link href="/dashboard/settings/language">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center text-sm overflow-hidden">
                {userRegion ? (
                  <img
                    src={`https://flagcdn.com/w40/${(userRegion || 'us').toLowerCase()}.png`}
                    alt={userRegion}
                    className="h-6 w-6 object-cover rounded-full"
                    onError={(e) => {
                      const el = e.currentTarget as HTMLImageElement;
                      el.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="select-none">{getFlagEmoji(userRegion)}</span>
                )}
              </div>
            </Link>
          ) : null}
        </div>
        
        {/* Mobile menu toggle - render only when viewport is mobile-sized */}
        {isMobile && (
          <div className="md:hidden text-white relative" onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? <CloseIcon /> : <MenuIcon />}
            {isLoggedIn && userRole === "ADMIN" && adminNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                {adminNotificationCount > 99 ? "99+" : adminNotificationCount}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div
          ref={mobileMenuRef}
          className="md:hidden flex flex-col gap-3 px-4 py-4 bg-black/40 backdrop-blur-md text-white font-light"
        >
          {navLinks.map((link) =>
            link.href ? (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="hover:text-gray-300 transition-colors flex items-center gap-2"
              >
                  <span className="flex-1 truncate">{link.name}</span>
              </Link>
            ) : (
              <button
                key={link.name}
                onClick={async () => {
                  await link.onClick?.();
                  setIsOpen(false);
                }}
                className="text-left hover:text-gray-300 transition-colors"
              >
                {link.name}
              </button>
            )
          )}

          {isLoggedIn && userRole !== "ADMIN" && userRole !== "LANDLORD" && (
            <Link
              href="/dashboard/applications"
              className="px-4 py-2 rounded-md font-medium mt-2"
              style={{ background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)" }}
              onClick={() => setIsOpen(false)}
            >
              Become A Host
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
