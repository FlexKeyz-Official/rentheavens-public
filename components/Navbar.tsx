"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

// Icons
const MenuIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const CloseIcon = () => (
  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

type NavLink = {
  name: string;
  href?: string;
  onClick?: () => Promise<void>;
};

export default function Navbar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check authentication status
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/check", {
          credentials: "include",
        });
        const data = await response.json();
        setIsLoggedIn(data.isAuthenticated);
      } catch (error) {
        console.error("Auth check failed:", error);
        setIsLoggedIn(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });

      if (res.ok) {
        setIsLoggedIn(false);
        // Force a hard refresh to clear all state
        window.location.href = "/";
      }
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const publicLinks: NavLink[] = [
    { name: "Home", href: "/" },
    { name: "Listings", href: "/listings" },
  ];

  const authLinks: NavLink[] = isLoggedIn
    ? [
        { name: "Explore", href: "/listings" },
        { name: "Dashboard", href: "/dashboard" },
        { name: "Logout", onClick: handleLogout },
      ]
    : [
        { name: "Login", href: "/auth/login" },
        { name: "Signup", href: "/auth/signup" },
      ];

  // Combine public and auth links
  const allLinks = [...publicLinks, ...authLinks];

  // Don't render auth links until we know the auth status
  if (isLoading) {
    return (
      <nav
        className={`fixed top-0 left-0 w-full z-[9999] transition-all duration-300 ${
          scrolled ? "backdrop-blur-lg shadow-md" : ""
        }`}
        style={{
          background: "linear-gradient(135deg, #0077ff 0%, #80ff72 100%)",
        }}
      >
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center text-white">
          <Link href="/" className="font-semibold text-xl tracking-tight">
            Rent Heavens
          </Link>
          <div className="hidden md:flex gap-8 font-light">
            <Link href="/" className="relative group">
              Home
              <span className="absolute bottom-[-4px] left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
            </Link>
            <Link href="/listings" className="relative group">
              Listings
              <span className="absolute bottom-[-4px] left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
            </Link>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-[9999] transition-all duration-300 ${
        scrolled ? "backdrop-blur-lg shadow-md" : ""
      }`}
      style={{
        background: "linear-gradient(135deg, #0077ff 0%, #80ff72 100%)",
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center text-white">
        <Link href="/" className="font-semibold text-xl tracking-tight">
          Rent Heavens
        </Link>

        <div className="hidden md:flex gap-8 font-light">
          {allLinks.map((link) => 
            link.href ? (
              <Link key={link.name} href={link.href} className="relative group">
                {link.name}
                <span className="absolute bottom-[-4px] left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
              </Link>
            ) : (
              <button
                key={link.name}
                onClick={link.onClick}
                className="relative group text-white"
              >
                {link.name}
                <span className="absolute bottom-[-4px] left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
              </button>
            )
          )}
        </div>

        <div className="md:hidden text-white" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <CloseIcon /> : <MenuIcon />}
        </div>

        {isLoggedIn && (
          <Link
            href="/create"
            className="hidden md:block px-4 py-2 rounded-md font-medium ml-4"
            style={{
              background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)",
            }}
          >
            List Apartment
          </Link>
        )}
      </div>

      {isOpen && (
        <div className="md:hidden flex flex-col gap-4 px-6 py-4 bg-black/40 backdrop-blur-md text-white font-light">
          {allLinks.map((link) => 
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
                onClick={() => {
                  setIsOpen(false);
                  link.onClick?.();
                }}
                className="text-left hover:text-gray-300 transition-colors"
              >
                {link.name}
              </button>
            )
          )}
          {isLoggedIn && (
            <Link
              href="/create"
              className="px-4 py-2 rounded-md font-medium"
              style={{
                background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)",
              }}
              onClick={() => setIsOpen(false)}
            >
              List Apartment
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}