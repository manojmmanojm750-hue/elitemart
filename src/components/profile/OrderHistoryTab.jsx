import { Link } from 'react-router-dom';
import { useUser } from '../../context/UserContext';
import { formatCurrency } from '../../utils/formatCurrency';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function OrderHistoryTab() {
  const { orders } = useUser();

  return (
    <section className="profile-section">
      <h2>Order History</h2>
      {orders.length === 0 ? (
        <p>You have not placed any orders yet.</p>
      ) : (
        <div className="order-list">
          {orders.map((order) => (
            <div key={order.id} className="order-item-card">
              <div className="order-header">
                <span className="order-number">Order #{order.id}</span>
                <span className="order-date">Placed on {order.date}</span>
                <span className="order-status">{order.status}</span>
                {order.total !== undefined && (
                  <span className="order-number">
                    Total: {formatCurrency(order.total)}
                  </span>
                )}
              </div>
              <div className="order-products">
                {order.items.map((item) => (
                  <Link
                    key={item.id}
                    to={`/products/${item.id}`}
                    className="order-product"
                  >
                    <img
                      src={item.image || FALLBACK_IMAGE}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                    <div className="product-info">
                      <h4>{item.name}</h4>
                      <p>
                        {formatCurrency(item.price)}
                        {item.quantity > 1 ? ` × ${item.quantity}` : ''}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
