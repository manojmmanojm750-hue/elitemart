import { EmptyState } from '../components/common/EmptyState';

export function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '40px 20px' }}>
      <EmptyState
        title="404 - Page Not Found"
        message="The page you requested could not be found."
        actionLabel="Return Home"
        actionTo="/"
      />
    </div>
  );
}
