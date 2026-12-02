import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductsContext';
import { useNotification } from '../context/NotificationContext';
import { formatCurrency } from '../utils/formatCurrency';
import { RatingStars } from '../components/common/RatingStars';
import { EmptyState } from '../components/common/EmptyState';
import { ProductCarousel } from '../components/common/ProductCarousel';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function WishlistPage() {
  const navigate = useNavigate();
  const { wishlist, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { products } = useProducts();
  const { showNotification } = useNotification();
  const [addedIds, setAddedIds] = useState({});

  const recommendedProducts = useMemo(() => {
    const wishlistIds = new Set(wishlist.map((item) => item.id));
    return products.filter((p) => !wishlistIds.has(p.id)).slice(0, 6);
  }, [products, wishlist]);

  const handleAddSingleToCart = (item) => {
    addToCart(item);
    setAddedIds((prev) => ({ ...prev, [item.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [item.id]: false }));
    }, 2000);
  };

  const handleAddAllToCart = () => {
    if (wishlist.length === 0) return;
    wishlist.forEach((item) => addToCart(item, 1, { silent: true }));
    showNotification(`Added ${wishlist.length} items to cart!`, 'success');
    const nextAdded = {};
    wishlist.forEach((item) => {
      nextAdded[item.id] = true;
    });
    setAddedIds(nextAdded);
    setTimeout(() => setAddedIds({}), 2000);
  };

  const handleClearWishlist = () => {
    if (window.confirm('Are you sure you want to clear your wishlist?')) {
      clearWishlist();
      showNotification('Wishlist cleared', 'info');
    }
  };

  return (
    <>
      <div className="wishlist-container">
        <h1>My Wishlist</h1>

        {wishlist.length === 0 ? (
          <EmptyState
            className="empty-wishlist"
            title="Your wishlist is empty"
            message="Add items to your wishlist to keep track of products you want to buy later."
            actionLabel="Continue Shopping"
            actionTo="/"
          />
        ) : (
          <>
            <div className="wishlist-content" id="wishlist-content">
              {wishlist.map((item) => (
                <div key={item.id} className="wishlist-item">
                  <img
                    src={item.image || FALLBACK_IMAGE}
                    alt={item.name}
                    onClick={() => navigate(`/products/${item.id}`)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                  />
                  <h3 onClick={() => navigate(`/products/${item.id}`)}>
                    {item.name}
                  </h3>
                  <RatingStars rating={item.rating} showReviews={false} />
                  <div className="price">{formatCurrency(item.price)}</div>
                  <div className="wishlist-actions">
                    <button
                      type="button"
                      className="add-to-cart-btn"
                      disabled={Boolean(addedIds[item.id])}
                      onClick={() => handleAddSingleToCart(item)}
                    >
                      {addedIds[item.id] ? 'Added!' : 'Add to Cart'}
                    </button>
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => {
                        removeFromWishlist(item.id);
                        showNotification('Removed from wishlist', 'info');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="wishlist-page-actions">
              <button
                type="button"
                className="add-all-to-cart"
                id="add-all-to-cart"
                onClick={handleAddAllToCart}
              >
                Add All to Cart
              </button>
              <button
                type="button"
                className="clear-wishlist"
                id="clear-wishlist"
                onClick={handleClearWishlist}
              >
                Clear Wishlist
              </button>
            </div>
          </>
        )}
      </div>

      {recommendedProducts.length > 0 && (
        <section className="recommended-products">
          <h2>You might also like</h2>
          <ProductCarousel
            products={recommendedProducts}
            layout="carousel"
            cardProps={{
              showAddToWishlistOnly: true,
              showReviewsCount: false,
              showDiscount: false,
            }}
          />
        </section>
      )}
    </>
  );
}
