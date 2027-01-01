import { Link, useLocation } from 'wouter';
import { Brand } from './Brand';

const pages = [
  { path: '/', label: '時刻表' },
  { path: '/banks', label: '銀行' },
  { path: '/records', label: '紀錄' },
  { path: '/profile', label: '個人設定' },
];

export function Navigation() {
  const [location] = useLocation();
  const current = Math.max(0, pages.findIndex(({ path }) => path === location));
  return (
    <header className="topbar sticky top-0 z-20 border-b border-line pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-10 px-4 sm:flex-nowrap sm:px-8">
        <Link href="/" className="press flex h-12 items-center sm:h-14" aria-label="Catcher 首頁">
          <Brand />
        </Link>
        <nav aria-label="主選單" className="relative grid w-full grid-cols-4 sm:w-96">
          {pages.map(({ path, label }, index) => (
            <Link
              key={path}
              href={path}
              aria-current={index === current ? 'page' : undefined}
              className="press grid h-11 place-items-center text-sm text-muted hover:text-ink aria-[current]:font-bold aria-[current]:text-ink sm:h-14"
            >
              {label}
            </Link>
          ))}
          <span
            aria-hidden
            className="absolute -bottom-px left-0 h-1 w-1/4 bg-accent transition-transform duration-500 ease-glide"
            style={{ transform: `translateX(${current * 100}%)` }}
          />
        </nav>
      </div>
    </header>
  );
}
