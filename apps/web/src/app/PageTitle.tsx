import type { ReactNode } from 'react';

export const PageTitle = ({ children, action }: { children: string; action?: ReactNode }) => (
  <div className="enter mb-5 flex min-h-11 items-center justify-between gap-4">
    <h1 className="text-xl font-bold">{children}</h1>
    {action}
  </div>
);
