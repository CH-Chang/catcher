import { Progress } from '../ui/Progress';
import { Brand } from './Brand';

export const LoadingPage = () => (
  <main aria-busy className="mx-auto max-w-4xl px-4 pt-4 sm:px-8">
    <Progress active className="fixed! inset-x-0 top-0" />
    <div className="flex h-12 items-center">
      <Brand />
    </div>
    <div className="appear-late mt-12 grid gap-3">
      <div className="skeleton h-9 w-40 rounded-lg" />
      <div className="skeleton mt-4 h-20 rounded-xl" />
      <div className="skeleton h-20 rounded-xl" />
      <div className="skeleton h-20 rounded-xl" />
    </div>
  </main>
);
