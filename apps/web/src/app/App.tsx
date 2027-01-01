import { startApp, useCatcher } from '@catcher/client';
import { Route, Switch } from 'wouter';
import { BatteryDialog } from '../features/battery/BatteryDialog';
import { BanksPage } from '../features/banks/BanksPage';
import { LeaveDialog } from '../features/leave/LeaveDialog';
import { PlanEditor } from '../features/plan-editor/PlanEditor';
import { ProfilePage } from '../features/profile/ProfilePage';
import { RecordsPage } from '../features/records/RecordsPage';
import { RunDialog } from '../features/run/RunDialog';
import { SignInPage } from '../features/sign-in/SignInPage';
import { TimetablePage } from '../features/timetable/TimetablePage';
import { UpdateDialog } from '../features/update/UpdateDialog';
import { WelcomePage } from '../features/welcome/WelcomePage';
import { Button } from '../ui/Button';
import { BackgroundDials } from '../ui/BackgroundDials';
import { Toaster } from '../ui/Toaster';
import { LoadingPage } from './LoadingPage';
import { Navigation } from './Navigation';
import { useClockRefresh } from './use-clock-refresh';

export const App = () => (
  <>
    <BackgroundDials />
    <Content />
    <Toaster />
  </>
);

function Content() {
  const status = useCatcher((state) => state.status);
  const isNew = useCatcher((state) => state.connection === null);
  if (status === 'loading') return <LoadingPage />;
  if (isNew) return <WelcomePage />;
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
  return <SignedInPages />;
}

function SignedInPages() {
  useClockRefresh();
  return (
    <>
      <Navigation />
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-16 sm:px-8 sm:pt-8">
        <Switch>
          <Route path="/banks" component={BanksPage} />
          <Route path="/records" component={RecordsPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route component={TimetablePage} />
        </Switch>
      </main>
      <PlanEditor />
      <RunDialog />
      <UpdateDialog />
      <LeaveDialog />
      <BatteryDialog />
    </>
  );
}
