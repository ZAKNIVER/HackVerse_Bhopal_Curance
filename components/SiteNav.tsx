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
    <header className="sticky top-0 z-50 h-16 w-full border-b border-[rgba(244,243,238,0.14)] bg-[#0A0A0A]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-6 lg:px-10">
        <Link href="/" prefetch={true} className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 text-base font-extrabold tracking-[-0.04em] text-[#F4F3EE]">
            <span className="h-2 w-2 rounded-full bg-[#FF4500]" />
            CURANCE
          </span>
          <span className="font-mono-sys hidden sm:inline text-xs uppercase tracking-[0.16em] text-[#A1A1AA]">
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
                className={`font-mono-sys relative py-1.5 text-xs uppercase tracking-[0.16em] transition-colors after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-[#FF4500] after:transition-transform after:duration-200 ${
                  active
                    ? "text-[#F4F3EE] after:scale-x-100"
                    : "text-[#A1A1AA] hover:text-[#F4F3EE] after:scale-x-0 hover:after:scale-x-100"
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
          className="font-mono-sys inline-flex items-center rounded-none bg-[#F4F3EE] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0A0A0A] transition-colors hover:bg-[#FF4500] hover:text-white"
        >
          LAUNCH COMMAND ↗
        </Link>
      </div>
    </header>
  );
}
