import type { ReactNode } from 'react';

export const PageTitle = ({ children, action }: { children: string; action?: ReactNode }) => (
  <div className="enter mb-8 flex min-h-11 items-center justify-between gap-4">
    <h1 className="text-3xl font-bold tracking-tight">{children}</h1>
    {action}
  </div>
);
