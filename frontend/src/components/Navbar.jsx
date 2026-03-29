'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    {children}
  </svg>
);

const icons = {
  discover: (
    <Icon>
      <path d="M12 3l6 6-6 12-6-12 6-6z" />
      <path d="M12 10l2 4-2 1-2-1 2-4z" />
    </Icon>
  ),
  friends: (
    <Icon>
      <path d="M7 13a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />
      <path d="M17 12a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z" />
      <path d="M3 20c0-2.5 2.5-4 5-4s5 1.5 5 4" />
      <path d="M14 20c.2-1.8 1.7-3 3.6-3 1.1 0 2.1.3 2.9.9" />
    </Icon>
  ),
  chat: (
    <Icon>
      <path d="M6 18l-3 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6z" />
    </Icon>
  ),
  game: (
    <Icon>
      <path d="M4 4h16v16H4z" />
      <path d="M4 12h16M12 4v16" />
    </Icon>
  ),
  profile: (
    <Icon>
      <path d="M12 12a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" />
      <path d="M4 20c2-3 5-4 8-4s6 1 8 4" />
    </Icon>
  ),
  admin: (
    <Icon>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
      <path d="M9 12h6" />
    </Icon>
  )
};

const NavItem = ({ href, label, icon, active }) => (
  <Link
    href={href}
    onClick={() => {
      if (navigator?.vibrate) {
        navigator.vibrate(8);
      }
    }}
    className={`relative flex flex-col items-center gap-1 text-[11px] font-medium transition ${
      active ? 'text-white' : 'text-white/60 hover:text-white'
    }`}
  >
    <span
      className={`absolute -top-2 h-1 w-6 rounded-full bg-neon/80 transition-all duration-300 ${
        active ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
      }`}
    />
    <span
      className={`flex h-10 w-10 items-center justify-center rounded-2xl transition-all duration-300 ${
        active ? 'bg-white/20 shadow-lg shadow-neon/20 scale-105' : 'bg-white/5'
      }`}
    >
      {icon}
    </span>
    {label}
  </Link>
);

export default function Navbar() {
  const { user } = useAuth();
  const pathname = usePathname();

  const items = [
    { href: '/swipe', label: 'Decouvrir', icon: icons.discover },
    { href: '/friends', label: 'Amis', icon: icons.friends },
    { href: '/chat', label: 'Chat', icon: icons.chat },
    { href: '/profile', label: 'Profil', icon: icons.profile }
  ];
  const adminItem = { href: '/admin', label: 'Admin', icon: icons.admin };

  return (
    <nav className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 pb-[env(safe-area-inset-bottom)]">
      <div className="glass card-shadow rounded-[32px] px-4 py-3 flex items-center bg-white/5">
        {user ? (
          <div className="flex w-full items-center justify-between">
            {items.map((item) => (
              <NavItem
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                active={pathname === item.href || pathname.startsWith(item.href)}
              />
            ))}
            {user?.isAdmin && (
              <NavItem
                href={adminItem.href}
                label={adminItem.label}
                icon={adminItem.icon}
                active={pathname === adminItem.href || pathname.startsWith(adminItem.href)}
              />
            )}
          </div>
        ) : (
          <>
            <Link
              href="/login"
              className="flex-1 text-center rounded-full border border-white/20 py-2 text-sm text-white/80"
            >
              Connexion
            </Link>
            <Link
              href="/signup"
              className="ml-3 flex-1 text-center rounded-full bg-blush py-2 text-sm text-white"
            >
              Inscription
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
