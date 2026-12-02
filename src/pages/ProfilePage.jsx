import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { ProfileSidebar } from '../components/profile/ProfileSidebar';
import { PersonalInfoTab } from '../components/profile/PersonalInfoTab';
import { OrderHistoryTab } from '../components/profile/OrderHistoryTab';
import { AddressesTab } from '../components/profile/AddressesTab';
import { PaymentMethodsTab } from '../components/profile/PaymentMethodsTab';
import { SettingsTab } from '../components/profile/SettingsTab';
import { AuditDossierTab } from '../components/profile/AuditDossierTab';

const VALID_TABS = new Set([
  'personal-info',
  'order-history',
  'addresses',
  'payment-methods',
  'settings',
  'activity-audit',
]);

export function ProfilePage() {
  const { profile } = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    VALID_TABS.has(initialTab) ? initialTab : 'personal-info'
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && VALID_TABS.has(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
  };

  return (
    <div className="container">
      <div className="profile-container">
        <ProfileSidebar
          profile={profile}
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
        />

        <div className="profile-content">
          {activeTab === 'personal-info' && <PersonalInfoTab />}
          {activeTab === 'order-history' && <OrderHistoryTab />}
          {activeTab === 'addresses' && <AddressesTab />}
          {activeTab === 'payment-methods' && <PaymentMethodsTab />}
          {activeTab === 'settings' && <SettingsTab />}
          {activeTab === 'activity-audit' && <AuditDossierTab />}
        </div>
      </div>
    </div>
  );
}
