import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatCurrency';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function OrderSummary({
  items,
  subtotal,
  shipping,
  tax,
  total,
  onPlaceOrder,
  submitting = false,
}) {
  return (
    <div className="order-summary">
      <h2>Order Summary</h2>
      <div className="order-items">
        {items.map((item) => (
          <div key={item.id} className="order-item">
            <img
              src={item.image || FALLBACK_IMAGE}
              alt={item.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
            />
            <div className="order-item-details">
              <h4>{item.name}</h4>
              <div className="quantity">Quantity: {item.quantity}</div>
            </div>
            <div className="item-price">
              {formatCurrency(item.price * item.quantity)}
            </div>
          </div>
        ))}
      </div>

      <div className="order-totals">
        <div className="subtotal">
          Subtotal: <span>{formatCurrency(subtotal)}</span>
        </div>
        <div className="shipping">
          Shipping: <span>{shipping === 0 ? 'FREE' : formatCurrency(shipping)}</span>
        </div>
        <div className="tax">
          Tax: <span>{formatCurrency(tax)}</span>
        </div>
        <div className="total">
          Total: <span>{formatCurrency(total)}</span>
        </div>
      </div>

      <button
        type="button"
        className="place-order-btn"
        id="place-order-btn"
        disabled={submitting}
        onClick={onPlaceOrder}
      >
        {submitting ? 'Verifying account...' : 'Place Your Order'}
      </button>
      <p className="terms">
        By placing your order, you agree to Elite Mart&apos;s{' '}
        <Link to="/profile">Conditions of Use</Link> and{' '}
        <Link to="/profile">Privacy Notice</Link>.
      </p>
    </div>
  );
}
