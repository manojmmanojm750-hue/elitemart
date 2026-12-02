import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import { useNotification } from './NotificationContext';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);
const GUEST_WISHLIST_KEY = 'amazon-wishlist';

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

function mergeWishlistItems(userItems, guestItems) {
  const map = new Map();
  for (const item of userItems) {
    map.set(item.id, item);
  }
  for (const guestItem of guestItems) {
    if (!map.has(guestItem.id)) {
      map.set(guestItem.id, guestItem);
    }
  }
  return Array.from(map.values());
}

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const storageKey = user?.id
    ? `elitemart-wishlist-${user.id}`
    : GUEST_WISHLIST_KEY;
  const [wishlist, setWishlist] = useState(() =>
    readJsonStorage(GUEST_WISHLIST_KEY, [])
  );

  useEffect(() => {
    if (user?.id) {
      const userWishlist = readJsonStorage(storageKey, []);
      const guestWishlist = readJsonStorage(GUEST_WISHLIST_KEY, []);

      if (guestWishlist.length > 0) {
        const merged = mergeWishlistItems(userWishlist, guestWishlist);
        writeJsonStorage(storageKey, merged);
        window.localStorage.removeItem(GUEST_WISHLIST_KEY);
        setWishlist(merged);
      } else {
        setWishlist(userWishlist);
      }
    } else {
      setWishlist(readJsonStorage(GUEST_WISHLIST_KEY, []));
    }
  }, [user?.id, storageKey]);

  const updateAndPersist = useCallback(
    (updater) => {
      setWishlist((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        writeJsonStorage(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const isInWishlist = useCallback(
    (productId) => wishlist.some((item) => item.id === productId),
    [wishlist]
  );

  const addToWishlist = useCallback(
    (product) => {
      if (!product) return;
      if (wishlist.some((item) => item.id === product.id)) {
        showNotification('Already in your wishlist!', 'info');
        return;
      }
      updateAndPersist((prev) => [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          image:
            product.images?.[0] || product.image || '/images/Elite-mart.png',
          rating: product.rating ?? 4.5,
        },
      ]);
      showNotification('Added to wishlist!', 'success');
    },
    [wishlist, updateAndPersist, showNotification]
  );

  const removeFromWishlist = useCallback(
    (productId) => {
      updateAndPersist((prev) => prev.filter((item) => item.id !== productId));
    },
    [updateAndPersist]
  );

  const toggleWishlist = useCallback(
    (product) => {
      if (!product) return;
      if (isInWishlist(product.id)) {
        removeFromWishlist(product.id);
        showNotification('Removed from wishlist', 'info');
      } else {
        addToWishlist(product);
      }
    },
    [isInWishlist, removeFromWishlist, addToWishlist, showNotification]
  );

  const clearWishlist = useCallback(() => {
    updateAndPersist([]);
  }, [updateAndPersist]);

  const wishlistCount = useMemo(() => wishlist.length, [wishlist]);

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        wishlistCount,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
