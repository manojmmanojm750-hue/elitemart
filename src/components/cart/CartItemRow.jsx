import { Link } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatCurrency';
import { QuantitySelector } from '../common/QuantitySelector';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function CartItemRow({ item, onUpdateQuantity, onRemove }) {
  const subtotal = item.price * item.quantity;

  return (
    <div className="cart-item">
      <Link to={`/products/${item.id}`}>
        <img
          src={item.image || FALLBACK_IMAGE}
          alt={item.name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
      </Link>
      <div className="cart-item-details">
        <h3>
          <Link to={`/products/${item.id}`}>{item.name}</Link>
        </h3>
        <div className="price">{formatCurrency(item.price)}</div>
        <div className="cart-item-controls">
          <div className="quantity-controls">
            <QuantitySelector
              value={item.quantity}
              min={1}
              max={99}
              onChange={(qty) => onUpdateQuantity(item.id, qty)}
            />
          </div>
          <button
            type="button"
            className="remove-item"
            onClick={() => onRemove(item.id)}
          >
            Delete
          </button>
        </div>
        <div className="item-subtotal">Subtotal: {formatCurrency(subtotal)}</div>
      </div>
    </div>
  );
}
