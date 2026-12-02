import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { ToastContainer } from '../common/ToastContainer';
import { VisitorBehaviorTracker } from '../analytics/VisitorBehaviorTracker';
import { FirstVisitEmailModal } from '../analytics/FirstVisitEmailModal';

export function Layout() {
  return (
    <>
      <VisitorBehaviorTracker />
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <FirstVisitEmailModal />
      <ToastContainer />
    </>
  );
}
