"use client";
import Link from "next/link";
import { useState, useEffect } from "react";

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

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Listings", href: "/listings" },
    { name: "Login", href: "/login" },
    { name: "Signup", href: "/signup" },
    { name: "Dashboard", href: "/dashboard" },
  ];

  return (
    <nav
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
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
          {navLinks.map(({ name, href }) => (
            <Link key={name} href={href} className="relative group">
              {name}
              <span className="absolute bottom-[-4px] left-0 h-[2px] w-full scale-x-0 bg-white group-hover:scale-x-100 transition-transform duration-300 origin-left"></span>
            </Link>
          ))}
        </div>

        <div className="md:hidden text-white" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <CloseIcon /> : <MenuIcon />}
        </div>

        <Link
          href="/create"
          className="hidden md:block px-4 py-2 rounded-md font-medium ml-4"
          style={{
            background: "linear-gradient(135deg, #ff1b1b 0%, #5a0e75 100%)",
          }}
        >
          List Apartment
        </Link>
      </div>

      {isOpen && (
        <div className="md:hidden flex flex-col gap-4 px-6 py-4 bg-black/40 backdrop-blur-md text-white font-light">
          {navLinks.map(({ name, href }) => (
            <Link key={name} href={href} onClick={() => setIsOpen(false)}>
              {name}
            </Link>
          ))}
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
        </div>
      )}
    </nav>
  );
}
