import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatCurrency';

export function CartSummary({ itemCount, subtotal, onCheckout, onClearCart }) {
  return (
    <div className="cart-summary">
      <div className="subtotal" id="subtotal">
        Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'}):{' '}
        {formatCurrency(subtotal)}
      </div>
      <button
        type="button"
        className="checkout-btn"
        id="checkout-btn"
        onClick={onCheckout}
      >
        Proceed to Checkout
      </button>
      <div className="cart-actions">
        <Link to="/" className="continue-shopping">
          Continue Shopping
        </Link>
        <button
          type="button"
          className="clear-cart"
          id="clear-cart"
          onClick={onClearCart}
        >
          Clear Cart
        </button>
      </div>
    </div>
  );
}
