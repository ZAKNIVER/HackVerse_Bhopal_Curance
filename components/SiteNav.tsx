"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/", label: "OVERVIEW" },
  { href: "/assistant", label: "CURANCE AI" },
  { href: "/whatsapp", label: "WHATSAPP" },
  { href: "/download", label: "INSTALL" },
];

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-white/[0.1] bg-[#081116]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 lg:px-10">
        <Link href="/" prefetch={true} className="flex items-center gap-2.5">
          <span className="font-display inline-flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#F4F1EA]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F5C451] shadow-[0_0_12px_rgba(245,196,81,0.65)]" />
            CURANCE
          </span>
          <span className="font-mono-sys hidden sm:inline text-xs uppercase tracking-[0.14em] text-[#94A3B8]">
            / BHOPAL
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                className={`font-mono-sys relative py-1.5 text-xs uppercase tracking-[0.14em] transition-colors duration-200 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-[#F5C451] after:transition-transform after:duration-200 ${
                  active
                    ? "text-[#F5C451] after:scale-x-100"
                    : "text-[#94A3B8] hover:text-[#F4F1EA] after:scale-x-0 hover:after:scale-x-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/app"
          prefetch={true}
          className="font-mono-sys inline-flex items-center rounded-lg bg-[#F5C451] px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#081116] transition-all duration-200 hover:bg-[#2DD4BF] hover:text-[#081116]"
        >
          LAUNCH COMMAND ↗
        </Link>
      </div>
    </header>
  );
}
