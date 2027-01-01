import { startApp, useCatcher } from '@catcher/client';
import { Route, Switch } from 'wouter';
import { RecordsPage } from '../features/records/RecordsPage';
import { RunDialog } from '../features/run/RunDialog';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SignInPage } from '../features/sign-in/SignInPage';
import { TimetablePage } from '../features/timetable/TimetablePage';
import { Button } from '../ui/Button';
import { Toaster } from '../ui/Toaster';
import { LoadingPage } from './LoadingPage';
import { Navigation } from './Navigation';

export const App = () => (
  <>
    <Content />
    <Toaster />
  </>
);

function Content() {
  const status = useCatcher((state) => state.status);
  if (status === 'loading') return <LoadingPage />;
  if (status === 'signed-out') return <SignInPage />;
  if (status === 'failed') {
    return (
      <main className="enter mx-auto grid min-h-dvh max-w-sm content-center gap-4 px-6">
        <h1 className="text-2xl font-bold">目前連不上伺服器</h1>
        <p className="text-muted">請檢查網路後再試一次。</p>
        <Button variant="primary" onClick={startApp} className="justify-self-start">
          重新連線
        </Button>
      </main>
    );
  }
  return (
    <>
      <Navigation />
      <main className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-8 sm:pt-10 sm:pb-16">
        <Switch>
          <Route path="/records" component={RecordsPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route component={TimetablePage} />
        </Switch>
      </main>
      <RunDialog />
    </>
  );
}
