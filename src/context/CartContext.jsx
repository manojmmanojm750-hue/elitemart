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

const CartContext = createContext(null);
const GUEST_CART_KEY = 'amazon-cart';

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

function mergeCartItems(userItems, guestItems) {
  const map = new Map();
  for (const item of userItems) {
    map.set(item.id, { ...item });
  }
  for (const guestItem of guestItems) {
    const existing = map.get(guestItem.id);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + guestItem.quantity);
    } else {
      map.set(guestItem.id, { ...guestItem });
    }
  }
  return Array.from(map.values());
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const storageKey = user?.id ? `elitemart-cart-${user.id}` : GUEST_CART_KEY;
  const [cart, setCart] = useState(() => readJsonStorage(GUEST_CART_KEY, []));

  // Sync and merge guest cart when user signs in or switches accounts
  useEffect(() => {
    if (user?.id) {
      const userCart = readJsonStorage(storageKey, []);
      const guestCart = readJsonStorage(GUEST_CART_KEY, []);

      if (guestCart.length > 0) {
        const merged = mergeCartItems(userCart, guestCart);
        writeJsonStorage(storageKey, merged);
        window.localStorage.removeItem(GUEST_CART_KEY);
        setCart(merged);
        showNotification('Merged your guest cart with your account.', 'info');
      } else {
        setCart(userCart);
      }
    } else {
      setCart(readJsonStorage(GUEST_CART_KEY, []));
    }
  }, [user?.id, storageKey, showNotification]);

  const updateAndPersist = useCallback(
    (updater) => {
      setCart((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        writeJsonStorage(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  const addToCart = useCallback(
    (product, quantity = 1, { silent = false } = {}) => {
      if (!product) return;
      const qty = Math.max(1, Number(quantity) || 1);

      updateAndPersist((prev) => {
        const existing = prev.find((item) => item.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.id === product.id
              ? { ...item, quantity: Math.min(99, item.quantity + qty) }
              : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            image:
              product.images?.[0] || product.image || '/images/Elite-mart.png',
            quantity: Math.min(99, qty),
          },
        ];
      });

      if (!silent) {
        showNotification('Added to cart!', 'success');
      }
    },
    [updateAndPersist, showNotification]
  );

  const removeFromCart = useCallback(
    (productId) => {
      updateAndPersist((prev) => prev.filter((item) => item.id !== productId));
    },
    [updateAndPersist]
  );

  const updateCartItemQuantity = useCallback(
    (productId, quantity) => {
      const parsed = Number(quantity);
      if (Number.isNaN(parsed) || parsed <= 0) {
        updateAndPersist((prev) =>
          prev.filter((item) => item.id !== productId)
        );
        return;
      }
      const clamped = Math.min(99, parsed);
      updateAndPersist((prev) =>
        prev.map((item) =>
          item.id === productId ? { ...item, quantity: clamped } : item
        )
      );
    },
    [updateAndPersist]
  );

  const clearCart = useCallback(() => {
    updateAndPersist([]);
  }, [updateAndPersist]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        removeFromCart,
        updateCartItemQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
