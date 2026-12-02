import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { calculateDiscount } from '../../utils/calculateDiscount';
import { RatingStars } from './RatingStars';

const FALLBACK_IMAGE = '/images/Elite-mart.png';

export function ProductCard({
  product,
  showActions = false,
  showAddToCartOnly = false,
  showAddToWishlistOnly = false,
  showReviewsCount = true,
  showDiscount = true,
}) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist, addToWishlist } = useWishlist();

  const discount = showDiscount
    ? calculateDiscount(product.price, product.originalPrice)
    : 0;
  const wishlisted = isInWishlist(product.id);
  const imageSrc = product.images?.[0] || FALLBACK_IMAGE;

  const goToDetails = () => {
    navigate(`/products/${product.id}`);
  };

  return (
    <div
      className="product-card"
      onClick={goToDetails}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          goToDetails();
        }
      }}
    >
      <div>
        <img
          src={imageSrc}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
        />
        <h3>{product.name}</h3>
      </div>

      <div>
        <RatingStars
          rating={product.rating}
          showReviews={showReviewsCount}
          reviewsCount={product.reviews}
        />
        <div className="price">{formatCurrency(product.price)}</div>
        {discount > 0 && (
          <div>
            <span className="original-price">
              {formatCurrency(product.originalPrice)}
            </span>
            <span className="discount">{discount}% off</span>
          </div>
        )}

        {showActions && (
          <div className="product-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="add-to-cart-btn"
              onClick={() => addToCart(product)}
            >
              Add to Cart
            </button>
            <button
              type="button"
              className={`add-to-wishlist-btn ${wishlisted ? 'wishlisted' : ''}`}
              onClick={() => toggleWishlist(product)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              {wishlisted ? '♥' : '♡'}
            </button>
          </div>
        )}

        {showAddToCartOnly && (
          <div className="product-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="add-to-cart-btn"
              onClick={() => addToCart(product)}
            >
              Add to Cart
            </button>
          </div>
        )}

        {showAddToWishlistOnly && (
          <div className="product-actions" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`add-to-wishlist-btn ${wishlisted ? 'wishlisted' : ''}`}
              style={{ width: '100%', fontSize: '14px' }}
              onClick={() => addToWishlist(product)}
            >
              {wishlisted ? '♥ In Wishlist' : '♡ Add to Wishlist'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
