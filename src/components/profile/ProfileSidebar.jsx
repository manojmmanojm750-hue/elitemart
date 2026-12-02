import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const TABS = [
  { id: 'personal-info', label: 'Personal Information' },
  { id: 'order-history', label: 'Order History' },
  { id: 'addresses', label: 'Addresses' },
  { id: 'payment-methods', label: 'Payment Methods' },
  { id: 'settings', label: 'Account Settings' },
  { id: 'activity-audit', label: 'Behavior Audit Dossier' },
];

export function ProfileSidebar({ profile, activeTab, onSelectTab }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const fullName = `${profile.firstName || user?.firstName || ''} ${
    profile.lastName || user?.lastName || ''
  }`.trim() || 'Elite Mart User';
  const email = profile.email || user?.email || '';
  const avatarUrl = profile.avatarUrl || user?.avatarUrl;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="profile-sidebar">
      <div className="profile-avatar">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={fullName}
            className="profile-avatar-img"
            referrerPolicy="no-referrer"
          />
        ) : (
          <i className="fas fa-user-circle" />
        )}
        <h3>{fullName}</h3>
        <p>{email}</p>
        {user?.emailVerified && (
          <span className="verified-badge">
            <i className="fas fa-check-circle" />
            {user.provider === 'google' ? 'Google Verified' : 'Email Verified'}
          </span>
        )}
      </div>

      <nav className="profile-nav" aria-label="Profile Sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'active' : ''}
            onClick={() => onSelectTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className="profile-signout-btn"
        onClick={handleSignOut}
      >
        Sign Out
      </button>
    </div>
  );
}
