import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUser } from '../context/UserContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { ShippingForm } from '../components/checkout/ShippingForm';
import { PaymentForm } from '../components/checkout/PaymentForm';
import { OrderSummary } from '../components/checkout/OrderSummary';
import { EmptyState } from '../components/common/EmptyState';
import {
  getVisitorBehavior,
  sendVisitorDossierEmail,
  syncBehaviorWithSupabase,
} from '../lib/visitorTracker';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, cartSubtotal, clearCart } = useCart();
  const { profile, addresses, addOrder } = useUser();
  const { user, verifyActiveUser, signOut } = useAuth();
  const { showNotification } = useNotification();

  const defaultAddress = addresses[0];

  const [shippingValues, setShippingValues] = useState({
    fullName: `${profile.firstName || user?.firstName || ''} ${profile.lastName || user?.lastName || ''
      }`.trim(),
    addressLine1: defaultAddress?.street || '',
    addressLine2: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US',
  });

  useEffect(() => {
    setShippingValues((prev) => {
      if (prev.fullName) return prev;
      const derivedName = `${profile.firstName || user?.firstName || ''} ${profile.lastName || user?.lastName || ''
        }`.trim();
      return derivedName ? { ...prev, fullName: derivedName } : prev;
    });
  }, [profile.firstName, profile.lastName, user?.firstName, user?.lastName]);

  const [paymentMethod, setPaymentMethod] = useState('credit-card');
  const [cardValues, setCardValues] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardName: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (cart.length === 0) {
    return (
      <div className="checkout-container">
        <h1>Checkout</h1>
        <EmptyState
          title="Your cart is empty"
          message="Add some products to your cart before proceeding to checkout."
          actionLabel="Browse Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const shippingCost = cartSubtotal > 25 ? 0 : 5.99;
  const tax = cartSubtotal * 0.08;
  const total = cartSubtotal + shippingCost + tax;

  const handleShippingChange = (e) => {
    const { name, value } = e.target;
    setShippingValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleCardChange = (e) => {
    const { name, value } = e.target;
    setCardValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    const requiredShipping = [
      ['fullName', 'Full name is required'],
      ['addressLine1', 'Address Line 1 is required'],
      ['city', 'City is required'],
      ['state', 'State/Province is required'],
      ['zipCode', 'ZIP Code is required'],
    ];

    requiredShipping.forEach(([field, msg]) => {
      if (!shippingValues[field].trim()) {
        nextErrors[field] = msg;
      }
    });

    if (paymentMethod === 'credit-card') {
      const requiredCard = [
        ['cardNumber', 'Card number is required'],
        ['expiryDate', 'Expiry date is required'],
        ['cvv', 'CVV is required'],
        ['cardName', 'Name on card is required'],
      ];
      requiredCard.forEach(([field, msg]) => {
        if (!cardValues[field].trim()) {
          nextErrors[field] = msg;
        }
      });
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validate()) {
      showNotification('Please fill in all required checkout fields.', 'error');
      return;
    }

    setSubmitting(true);
    const verification = await verifyActiveUser();
    if (!verification.valid) {
      setSubmitting(false);
      showNotification(
        verification.reason || 'Please sign in again to complete checkout.',
        'error'
      );
      navigate('/login?redirect=/checkout');
      return;
    }

    const behavior = getVisitorBehavior();

    const order = addOrder({
      userId: verification.user.id,
      userEmail: verification.user.email,
      visitorId: behavior.visitorId,
      leadScore: behavior.leadScore,
      items: cart.map((item) => ({ ...item })),
      subtotal: cartSubtotal,
      shipping: shippingCost,
      tax,
      total,
      paymentMethod,
      shippingAddress: shippingValues,
    });

    syncBehaviorWithSupabase({ keepalive: true });
    sendVisitorDossierEmail({
      email: verification.user.email,
      reason: `Order Placed #${order.id}`,
      order,
    });
    clearCart();
    setSubmitting(false);
    showNotification(
      `Order #${order.id} placed for ${verification.user.email}!`,
      'success'
    );
    navigate('/profile?tab=order-history');
  };

  const handleSwitchAccount = async () => {
    await signOut();
    navigate('/login?redirect=/checkout');
  };

  return (
    <div className="checkout-container">
      <h1>Checkout</h1>

      <div className="verified-user-banner">
        <div className="verified-user-info">
          <i className="fas fa-shield-alt" />
          <span>
            Verified {user?.provider === 'google' ? 'Google' : 'Email'} account:{' '}
            <strong>{user?.email}</strong>
          </span>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleSwitchAccount}
        >
          Switch Account
        </button>
      </div>

      <div className="checkout-content">
        <div className="checkout-form">
          <ShippingForm
            values={shippingValues}
            errors={errors}
            onChange={handleShippingChange}
          />
          <PaymentForm
            paymentMethod={paymentMethod}
            onMethodChange={setPaymentMethod}
            cardValues={cardValues}
            errors={errors}
            onCardChange={handleCardChange}
          />
        </div>

        <OrderSummary
          items={cart}
          subtotal={cartSubtotal}
          shipping={shippingCost}
          tax={tax}
          total={total}
          submitting={submitting}
          onPlaceOrder={handlePlaceOrder}
        />
      </div>
    </div>
  );
}
