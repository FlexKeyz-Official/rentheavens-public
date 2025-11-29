"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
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
};

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
      } else if (user && (user.id || user.email)) {
        setIsLoggedIn(true);
        setUserRole(user.role ?? null);
      } else if (data?.token) {
        setIsLoggedIn(true);
        setUserRole(data.role ?? null);
      } else {
        setIsLoggedIn(false);
        setUserRole(null);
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

  // publish nav height as a CSS variable so pages can offset themselves
  useEffect(() => {
    const setNavVar = () => {
      try {
        const h = navRef.current?.offsetHeight ?? 60;
        document.documentElement.style.setProperty("--nav-height", `${h}px`);
      } catch (e) {
        // ignore
      }
    };

    setNavVar();
    window.addEventListener("resize", setNavVar);
    return () => window.removeEventListener("resize", setNavVar);
  }, []);

  // initial check + listeners for storage changes and route navigation
  useEffect(() => {
    checkAuth();

    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "rh_auth") {
        // re-check auth when login state in localStorage changes
        checkAuth();
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [checkAuth]);

  // also refresh on route changes (helps when login redirects without full reload)
  useEffect(() => {
    checkAuth();
  }, [pathname, checkAuth]);

  // Scroll effect
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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

  // Nav links
  const navLinks: NavLink[] = isLoggedIn
    ? [
        { name: "Home", href: "/" },
        { name: "Explore", href: "/listings" },
        userRole === "ADMIN"
          ? { name: "Admin Dashboard", href: "/admin" }
          : { name: "Dashboard", href: "/dashboard" },
        { name: "Logout", onClick: handleLogout },
      ]
    : [
        { name: "Home", href: "/" },
        { name: "Explore", href: "/listings" },
        { name: "Login", href: "/auth/login" },
        { name: "Signup", href: "/auth/signup" },
      ];

  if (isLoading) {
    return (
      <nav
        className={`fixed top-0 left-0 w-full z-[9999] transition-all duration-300 ${
          scrolled ? "backdrop-blur-lg shadow-md" : ""
        }`}
        style={{ background: "linear-gradient(135deg, #0077ff 0%, #80ff72 100%)" }}
      >
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center text-white">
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
      <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center text-white">
        <Link href="/" className="font-semibold text-xl tracking-tight">
          Rent <span className="bg-pink-500 px-1 pb-1 rounded-md">Heavens</span>
        </Link>

        {/* Desktop menu */}
        <div className="hidden md:flex items-center gap-6 font-light">
          {navLinks.map((link) =>
            link.href ? (
              <Link
                key={link.name}
                href={link.href}
                className="relative group px-2 py-1 hover:text-gray-200 transition-colors"
              >
                {link.name}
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

          {isLoggedIn && userRole !== "ADMIN" && userRole !== "LANDLORD" && (
            <Link
              href="/dashboard/applications"
              className="ml-4 px-4 py-2 rounded-md font-medium"
              style={{ background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)" }}
            >
              Become A Host
            </Link>
          )}
        </div>

        {/* Mobile menu toggle removed from top bar - moved to the secondary bar below */}
      </div>

      {/* Secondary (page) bar: sits immediately under the main header and is fixed within this nav */}
      <div className="w-full border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between bg-white text-black">
          <div className="flex items-center gap-4">
            {/* Purple hamburger placed in secondary bar and controls mobile menu */}
            <button
              className="bg-purple-600 p-3 rounded-lg shadow-md text-white focus:outline-none"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Open menu"
            >
              {isOpen ? <CloseIcon /> : <MenuIcon />}
            </button>

            {/* Placeholder area for page heading — content pages may render their own headings; keep minimal here */}
            <div className="hidden sm:block font-medium">Overview</div>
          </div>

          {/* Right side icon (profile) kept for visual parity */}
          <div className="rounded-full bg-gray-100 p-2">
            <svg className="h-6 w-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5.121 17.804A9 9 0 1118.88 6.196 9 9 0 015.12 17.804z" />
            </svg>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden flex flex-col gap-3 px-4 py-4 bg-black/40 backdrop-blur-md text-white font-light">
          {navLinks.map((link) =>
            link.href ? (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="hover:text-gray-300 transition-colors"
              >
                {link.name}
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
