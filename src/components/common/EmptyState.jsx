import { Link } from 'react-router-dom';

export function EmptyState({
  title,
  message,
  actionLabel = 'Continue Shopping',
  actionTo = '/',
  onAction,
  className = 'empty-cart',
}) {
  return (
    <div className={className}>
      <h2>{title}</h2>
      <p>{message}</p>
      {onAction ? (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : (
        <Link to={actionTo}>
          <button type="button">{actionLabel}</button>
        </Link>
      )}
    </div>
  );
}
