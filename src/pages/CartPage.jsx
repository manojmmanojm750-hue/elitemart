import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useNotification } from '../context/NotificationContext';
import { CartItemRow } from '../components/cart/CartItemRow';
import { CartSummary } from '../components/cart/CartSummary';
import { EmptyState } from '../components/common/EmptyState';
import { ProductCarousel } from '../components/common/ProductCarousel';

export function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    cartCount,
    cartSubtotal,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const { products } = useProducts();
  const { showNotification } = useNotification();

  const recommendedProducts = useMemo(() => {
    const cartIds = new Set(cart.map((item) => item.id));
    return products.filter((p) => !cartIds.has(p.id)).slice(0, 6);
  }, [products, cart]);

  const handleClearCart = () => {
    if (window.confirm('Are you sure you want to clear your cart?')) {
      clearCart();
      showNotification('Cart cleared', 'info');
    }
  };

  return (
    <>
      <div className="cart-container">
        <h1>Shopping Cart</h1>

        {cart.length === 0 ? (
          <EmptyState
            title="Your Elite Mart Cart is empty"
            message="Shop today's deals and discover great products."
            actionLabel="Continue Shopping"
            actionTo="/"
          />
        ) : (
          <div className="cart-content">
            <div className="cart-items" id="cart-items">
              {cart.map((item) => (
                <CartItemRow
                  key={item.id}
                  item={item}
                  onUpdateQuantity={updateCartItemQuantity}
                  onRemove={(id) => {
                    removeFromCart(id);
                    showNotification('Item removed from cart', 'info');
                  }}
                />
              ))}
            </div>

            <CartSummary
              itemCount={cartCount}
              subtotal={cartSubtotal}
              onCheckout={() => navigate('/checkout')}
              onClearCart={handleClearCart}
            />
          </div>
        )}
      </div>

      {recommendedProducts.length > 0 && (
        <section className="recommended-products">
          <h2>Frequently bought together</h2>
          <ProductCarousel
            products={recommendedProducts}
            layout="carousel"
            cardProps={{
              showAddToCartOnly: true,
              showReviewsCount: false,
              showDiscount: false,
            }}
          />
        </section>
      )}
    </>
  );
}
