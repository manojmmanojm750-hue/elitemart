import { useState } from 'react';
import { useUser } from '../../context/UserContext';
import { useNotification } from '../../context/NotificationContext';

export function PaymentMethodsTab() {
  const { paymentMethods, addPaymentMethod, removePaymentMethod } = useUser();
  const { showNotification } = useNotification();
  const [showForm, setShowForm] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 4 || !expiry.trim()) {
      showNotification('Please enter valid card details.', 'error');
      return;
    }
    addPaymentMethod({
      brand: digits.startsWith('5') ? 'mastercard' : 'visa',
      last4: digits.slice(-4),
      expiry: expiry.trim(),
    });
    setCardNumber('');
    setExpiry('');
    setShowForm(false);
    showNotification('Payment method added!', 'success');
  };

  return (
    <section className="profile-section">
      <h2>Payment Methods</h2>
      <div className="payment-list">
        {paymentMethods.map((method) => (
          <div key={method.id} className="payment-card">
            <div className="card-info">
              <i className={`fab fa-cc-${method.brand}`} />
              <span>**** **** **** {method.last4}</span>
              <span>Expires {method.expiry}</span>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                removePaymentMethod(method.id);
                showNotification('Payment method removed', 'info');
              }}
            >
              Remove
            </button>
          </div>
        ))}

        {showForm ? (
          <form className="inline-add-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="new-card-number">Card Number</label>
              <input
                id="new-card-number"
                type="text"
                placeholder="1234 5678 9012 3456"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="new-card-expiry">Expiry (MM/YY)</label>
              <input
                id="new-card-expiry"
                type="text"
                placeholder="12/28"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                required
              />
            </div>
            <div className="inline-add-actions">
              <button type="submit" className="btn">
                Save Card
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => setShowForm(true)}
          >
            Add New Payment Method
          </button>
        )}
      </div>
    </section>
  );
}
