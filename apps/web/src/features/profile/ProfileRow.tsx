import { useId, type ReactNode } from 'react';

export function ProfileRow({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid items-start gap-x-12 gap-y-4 py-6 md:grid-cols-[16rem_1fr] lg:py-8">
      <div>
        <h2 id={id} className="text-lg font-bold">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{note}</p>
      </div>
      {children}
    </section>
  );
}
