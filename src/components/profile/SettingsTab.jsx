import { useUser } from '../../context/UserContext';
import { useNotification } from '../../context/NotificationContext';

export function SettingsTab() {
  const { settings, updateSettings } = useUser();
  const { showNotification } = useNotification();

  const handleToggle = (key, label) => {
    const nextValue = !settings[key];
    updateSettings({ [key]: nextValue });
    showNotification(
      `${label} ${nextValue ? 'enabled' : 'disabled'}`,
      'info'
    );
  };

  return (
    <section className="profile-section">
      <h2>Account Settings</h2>
      <div className="settings-list">
        <div className="setting-item">
          <div>
            <h3>Email Notifications</h3>
            <p>Receive deal alerts and weekly product highlights</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              handleToggle('emailNotifications', 'Email notifications')
            }
          >
            {settings.emailNotifications ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="setting-item">
          <div>
            <h3>Order SMS Alerts</h3>
            <p>Get delivery updates sent directly to your phone</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleToggle('orderSmsAlerts', 'Order SMS alerts')}
          >
            {settings.orderSmsAlerts ? 'Enabled' : 'Disabled'}
          </button>
        </div>

        <div className="setting-item">
          <div>
            <h3>Personalized Recommendations</h3>
            <p>Tailor product suggestions based on your browsing</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              handleToggle(
                'personalizedRecommendations',
                'Personalized recommendations'
              )
            }
          >
            {settings.personalizedRecommendations ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </div>
    </section>
  );
}
