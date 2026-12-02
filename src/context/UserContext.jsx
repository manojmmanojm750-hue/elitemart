import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { useAuth } from './AuthContext';

const UserContext = createContext(null);

const GUEST_PROFILE = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  avatarUrl: '',
};

const DEFAULT_SETTINGS = {
  emailNotifications: true,
  orderSmsAlerts: true,
  personalizedRecommendations: true,
};

function readJsonStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error);
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing localStorage key "${key}":`, error);
  }
}

export function UserProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.id || null;

  const keys = useMemo(
    () =>
      uid
        ? {
            profile: `elitemart-profile-${uid}`,
            addresses: `elitemart-addresses-${uid}`,
            payments: `elitemart-payments-${uid}`,
            orders: `elitemart-orders-${uid}`,
            settings: `elitemart-settings-${uid}`,
          }
        : null,
    [uid]
  );

  const [profile, setProfile] = useState(GUEST_PROFILE);
  const [addresses, setAddresses] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    if (!uid || !keys) {
      setProfile(GUEST_PROFILE);
      setAddresses([]);
      setPaymentMethods([]);
      setOrders([]);
      setSettings(DEFAULT_SETTINGS);
      return;
    }

    const savedProfile = readJsonStorage(keys.profile, null);
    const syncedProfile = {
      firstName: savedProfile?.firstName || user.firstName || '',
      lastName: savedProfile?.lastName || user.lastName || '',
      email: user.email || savedProfile?.email || '',
      phone: savedProfile?.phone || '',
      avatarUrl: user.avatarUrl || savedProfile?.avatarUrl || '',
    };
    writeJsonStorage(keys.profile, syncedProfile);
    setProfile(syncedProfile);

    setAddresses(readJsonStorage(keys.addresses, []));
    setPaymentMethods(readJsonStorage(keys.payments, []));
    setOrders(readJsonStorage(keys.orders, []));
    setSettings(readJsonStorage(keys.settings, DEFAULT_SETTINGS));
  }, [uid, keys, user?.firstName, user?.lastName, user?.email, user?.avatarUrl]);

  const updateProfile = useCallback(
    (nextProfile) => {
      setProfile((prev) => {
        const updated = { ...prev, ...nextProfile };
        if (keys) writeJsonStorage(keys.profile, updated);
        return updated;
      });
    },
    [keys]
  );

  const addAddress = useCallback(
    (address) => {
      setAddresses((prev) => {
        const updated = [...prev, { ...address, id: Date.now() }];
        if (keys) writeJsonStorage(keys.addresses, updated);
        return updated;
      });
    },
    [keys]
  );

  const updateAddress = useCallback(
    (id, nextValues) => {
      setAddresses((prev) => {
        const updated = prev.map((addr) =>
          addr.id === id ? { ...addr, ...nextValues } : addr
        );
        if (keys) writeJsonStorage(keys.addresses, updated);
        return updated;
      });
    },
    [keys]
  );

  const removeAddress = useCallback(
    (id) => {
      setAddresses((prev) => {
        const updated = prev.filter((addr) => addr.id !== id);
        if (keys) writeJsonStorage(keys.addresses, updated);
        return updated;
      });
    },
    [keys]
  );

  const addPaymentMethod = useCallback(
    (method) => {
      setPaymentMethods((prev) => {
        const updated = [...prev, { ...method, id: Date.now() }];
        if (keys) writeJsonStorage(keys.payments, updated);
        return updated;
      });
    },
    [keys]
  );

  const removePaymentMethod = useCallback(
    (id) => {
      setPaymentMethods((prev) => {
        const updated = prev.filter((m) => m.id !== id);
        if (keys) writeJsonStorage(keys.payments, updated);
        return updated;
      });
    },
    [keys]
  );

  const addOrder = useCallback(
    (orderData) => {
      const newOrder = {
        id: String(Math.floor(10000 + Math.random() * 90000)),
        userId: uid,
        userEmail: user?.email || '',
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        status: 'Confirmed',
        ...orderData,
      };
      setOrders((prev) => {
        const updated = [newOrder, ...prev];
        if (keys) writeJsonStorage(keys.orders, updated);
        return updated;
      });
      return newOrder;
    },
    [keys, uid, user?.email]
  );

  const updateSettings = useCallback(
    (partial) => {
      setSettings((prev) => {
        const updated = { ...prev, ...partial };
        if (keys) writeJsonStorage(keys.settings, updated);
        return updated;
      });
    },
    [keys]
  );

  // Cross-check ownership so only orders belonging to the active user are exposed
  const userOrders = useMemo(() => {
    if (!uid) return [];
    return orders.filter((order) => !order.userId || order.userId === uid);
  }, [orders, uid]);

  return (
    <UserContext.Provider
      value={{
        profile,
        updateProfile,
        addresses,
        addAddress,
        updateAddress,
        removeAddress,
        paymentMethods,
        addPaymentMethod,
        removePaymentMethod,
        orders: userOrders,
        addOrder,
        settings,
        updateSettings,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return ctx;
}
