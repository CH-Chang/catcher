import { Progress } from '../ui/Progress';
import { BrandMark } from './BrandMark';

export const LoadingPage = () => (
  <main aria-busy className="grid min-h-dvh place-items-center">
    <Progress active className="fixed! inset-x-0 top-0" />
    <div className="appear-late">
      <BrandMark moving />
    </div>
  </main>
);
