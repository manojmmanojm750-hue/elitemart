import { useNotification } from '../../context/NotificationContext';

export function ToastContainer() {
  const { notifications, removeNotification } = useNotification();

  if (notifications.length === 0) return null;

  return (
    <div className="toast-container" role="status" aria-live="polite">
      {notifications.map((item) => (
        <div key={item.id} className={`notification notification-${item.type}`}>
          <span>{item.message}</span>
          <button
            type="button"
            className="notification-close"
            onClick={() => removeNotification(item.id)}
            aria-label="Close notification"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
