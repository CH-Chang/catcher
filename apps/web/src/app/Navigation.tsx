import { CalendarClock, History, UserRound } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { Brand } from './Brand';

const pages = [
  { path: '/', label: '時刻表', icon: CalendarClock },
  { path: '/records', label: '紀錄', icon: History },
  { path: '/profile', label: '個人設定', icon: UserRound },
];

export function Navigation() {
  const [location] = useLocation();
  const current = Math.max(0, pages.findIndex(({ path }) => path === location));
  return (
    <header className="topbar z-20 sm:sticky sm:top-0">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-8">
        <Link href="/" className="press rounded-lg" aria-label="Catcher 首頁">
          <Brand />
        </Link>
        <nav
          aria-label="主選單"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0"
        >
          <div className="relative grid grid-cols-3">
            {pages.map(({ path, label, icon: Icon }, index) => (
              <Link
                key={path}
                href={path}
                aria-current={index === current ? 'page' : undefined}
                className="press flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-muted hover:text-ink aria-[current]:text-accent sm:min-h-11 sm:min-w-24 sm:flex-row sm:gap-2 sm:text-sm"
              >
                <Icon size={18} aria-hidden />
                {label}
              </Link>
            ))}
            <span
              aria-hidden
              className="absolute top-0 left-0 h-0.5 w-1/3 bg-accent transition-transform duration-500 ease-glide sm:top-auto sm:bottom-0"
              style={{ transform: `translateX(${current * 100}%)` }}
            />
          </div>
        </nav>
      </div>
    </header>
  );
}
