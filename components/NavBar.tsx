"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { label: "How It Works",  id: "how-it-works" },
  { label: "Who It Is For", id: "who-is-it-for" },
  { label: "The Pipeline",  id: "the-pipeline", green: true },
  { label: "About Us",      id: "about-us" },
];

function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export default function NavBar() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  // Hide the nav entirely on the dashboard
  if (pathname === "/dashboard") return null;

  return (
    <nav className="topnav">
      {/* Logo */}
      <Link href="/" className="topnav-logo">
        <div className="topnav-logo-icon">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M4 10h2l2-4 3 8 2-5 1 2h2" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        TwinSense
      </Link>

      {/* Centre nav links */}
      <div className="topnav-links">
        {/* Home link — scrolls to top on home, navigates to / on sub-pages */}
        {isHome ? (
          <button
            className="topnav-link"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            Home
          </button>
        ) : (
          <Link href="/" className="topnav-link">Home</Link>
        )}

        {sections.map(s => (
          isHome ? (
            <button
              key={s.id}
              className={`topnav-link${s.green ? " topnav-link-green" : ""}`}
              onClick={() => scrollTo(s.id)}
            >
              {s.label}
            </button>
          ) : (
            <Link
              key={s.id}
              href={`/#${s.id}`}
              className={`topnav-link${s.green ? " topnav-link-green" : ""}`}
            >
              {s.label}
            </Link>
          )
        ))}
      </div>

      {/* Right side */}
      <div className="topnav-right">
        <Link href="/login" className="topnav-signin">Sign in</Link>
      </div>
    </nav>
  );
}
