'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from './AuthProvider';

const BellIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
    <path d="M9.5 20a2.5 2.5 0 0 0 5 0" />
  </svg>
);

export default function NotificationCenter() {
  const {
    token,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    clearNotification,
    clearAllNotifications
  } = useAuth();
  const [open, setOpen] = useState(false);
  const latest = useMemo(() => notifications[0] || null, [notifications]);
  const [toast, setToast] = useState(null);
  const [toastId, setToastId] = useState('');

  useEffect(() => {
    if (!latest || latest.id === toastId) return;
    setToast(latest);
    setToastId(latest.id);
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [latest, toastId]);

  const toggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        markAllNotificationsRead();
      }
      return next;
    });
  };

  if (!token) return null;

  return (
    <>
      {toast && !open && (
        <div className="fixed top-4 right-4 z-50 max-w-xs rounded-2xl bg-white/10 border border-white/10 px-4 py-3 backdrop-blur">
          <p className="text-xs text-white/60">{toast.title}</p>
          <p className="text-sm text-white">{toast.body}</p>
        </div>
      )}

      <div className="fixed top-4 right-4 z-50">
        <button
          onClick={toggle}
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/10 border border-white/10 text-white/80 hover:text-white"
        >
          <BellIcon />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-[20px] rounded-full bg-blush text-[11px] text-white flex items-center justify-center px-1">
              {unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="mt-3 w-[320px] max-h-[60vh] overflow-y-auto rounded-2xl border border-white/10 bg-night/90 p-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Notifications</p>
              {notifications.length > 0 && (
                <button
                  onClick={clearAllNotifications}
                  className="text-xs text-white/50 hover:text-white"
                >
                  Tout effacer
                </button>
              )}
            </div>

            {notifications.length === 0 && (
              <p className="mt-3 text-xs text-white/50">Aucune notification.</p>
            )}

            {notifications.map((item) => (
              <div
                key={item.id}
                className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-white/60">{item.title}</p>
                    <p className="text-sm text-white">{item.body}</p>
                    {item.link && (
                      <Link href={item.link} className="text-xs text-neon mt-1 inline-block">
                        Ouvrir
                      </Link>
                    )}
                  </div>
                  <button
                    onClick={() => clearNotification(item.id)}
                    className="text-xs text-white/40 hover:text-white"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
