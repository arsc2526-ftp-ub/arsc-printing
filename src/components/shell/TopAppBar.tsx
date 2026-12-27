'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  CircleHalfDuotone,
  UserCircleDuotone,
} from '@/components/icons';
import { COPY_UI } from '@/lib/copy';
import { M3Pressable } from '@/components/m3';

export function TopAppBar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled((prev) => {
        if (!prev && y > 32) return true;
        if (prev && y < 24) return false;
        return prev;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const isAdminRoute = pathname?.startsWith('/admin') ?? false;

  const navLinks = [
    { href: '/', label: COPY_UI.navHome },
    { href: '/track', label: 'Lacak pesanan' },
    { href: '/queue', label: COPY_UI.navQueue },
  ];

  return (
    <header
      className={`sticky top-0 z-30 w-full transition-[height,background-color] duration-300 ${
        isAdminRoute
          ? 'h-16 bg-[var(--md-sys-color-surface-container)] border-b border-[var(--md-sys-color-outline-variant)]/40'
          : `border-b border-[var(--md-sys-color-outline-variant)] ${
              scrolled ? 'h-16 bg-[color-mix(in_srgb,var(--md-sys-color-surface)_90%,transparent)] backdrop-blur-xl' : 'h-20 bg-[var(--md-sys-color-surface)]'
            }`
      }`}
    >
      <div
        className={`${
          isAdminRoute ? 'w-full px-4 md:px-6' : 'page-frame'
        } h-full flex items-center gap-space4`}
      >
        <Link
          href="/"
          className="flex items-center gap-space3 min-h-[48px] text-[var(--md-sys-color-on-surface)]"
        >
          <Image src="/logo-arsc.png" alt="" width={148} height={84} className="h-10 w-auto shrink-0 md:h-11" priority />
          <span className="font-display text-titleMedium-emphasized whitespace-nowrap tracking-tight">{COPY_UI.brandName}</span>
        </Link>

        <nav aria-label="Navigasi utama" className="ml-auto hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`group relative inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm transition-colors hover:text-[var(--md-sys-color-primary)] ${
                  active ? 'font-semibold text-[var(--md-sys-color-primary)]' : 'font-medium text-[var(--md-sys-color-on-surface)]/80'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 bottom-1.5 origin-left bg-[var(--md-sys-color-primary)] ${
                    active ? 'h-px' : 'h-0.5 scale-x-0 transition-transform duration-200 ease-out group-hover:scale-x-100'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-space1 md:ml-0">
          <M3Pressable
            type="button"
            pair="surface"
            onClick={cycleTheme}
            aria-label="Ubah tema"
            data-testid="shell-theme-toggle"
            className="w-12 h-12 rounded-full flex items-center justify-center"
          >
            <CircleHalfDuotone className="w-6 h-6" aria-hidden="true" />
          </M3Pressable>

          <Link
            href="/member"
            aria-label="Akun anggota ARSC"
            className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-on-surface)]/8"
          >
            <UserCircleDuotone className="w-6 h-6" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
