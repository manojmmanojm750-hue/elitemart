import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatCurrency } from '../utils/formatCurrency';
import { calculateDiscount } from '../utils/calculateDiscount';
import { CATEGORY_MAP } from '../data/categories';
import { ImageGallery } from '../components/products/ImageGallery';
import { QuantitySelector } from '../components/common/QuantitySelector';
import { ProductCarousel } from '../components/common/ProductCarousel';
import { CustomerReviews } from '../components/products/CustomerReviews';
import { EmptyState } from '../components/common/EmptyState';

export function ProductDetailsPage() {
  const { id } = useParams();
  const { loading, error, getProductById, getRelatedProducts } = useProducts();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  const product = getProductById(id);
  const relatedProducts = useMemo(
    () => getRelatedProducts(product, 6),
    [getRelatedProducts, product]
  );

  if (loading) {
    return <div className="page-status">Loading product details...</div>;
  }

  if (error) {
    return <div className="page-status">{error}</div>;
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '40px 20px' }}>
        <EmptyState
          title="Product not found"
          message="The product you are looking for does not exist or may have been removed."
          actionLabel="Browse All Products"
          actionTo="/products"
        />
      </div>
    );
  }

  const discount = calculateDiscount(product.price, product.originalPrice);
  const wishlisted = isInWishlist(product.id);
  const filledStars = Math.max(0, Math.min(5, Math.floor(product.rating)));
  const categoryLabel =
    CATEGORY_MAP[product.category]?.label || product.category;
  const inStock = product.inStock !== false;

  return (
    <>
      <div className="product-details-container" id="product-details">
        <ImageGallery images={product.images} alt={product.name} />

        <div className="product-info">
          <h1>{product.name}</h1>

          <div className="product-rating">
            <div className="stars">
              {'★'.repeat(filledStars)}
              {'☆'.repeat(5 - filledStars)}
            </div>
            <div className="reviews-count">{product.reviews} reviews</div>
          </div>

          <div className="product-price">
            <span>{formatCurrency(product.price)}</span>
            {discount > 0 && (
              <>
                <span className="original-price">
                  {formatCurrency(product.originalPrice)}
                </span>
                <span className="discount">{discount}% off</span>
              </>
            )}
          </div>

          <div className="product-description">
            <h3>About this item</h3>
            <p>{product.description}</p>
          </div>

          <div className="product-meta">
            <p>
              <strong>Brand:</strong> {product.brand || 'Elite Mart'}
            </p>
            <p>
              <strong>Category:</strong> {categoryLabel}
            </p>
            <p>
              <strong>Availability:</strong>{' '}
              {inStock ? 'In Stock' : 'Out of Stock'}
            </p>
          </div>

          <div className="add-to-cart-section">
            <QuantitySelector
              value={quantity}
              min={1}
              max={99}
              onChange={setQuantity}
            />
            <button
              type="button"
              className="add-to-cart-btn"
              id="add-to-cart-btn"
              disabled={!inStock}
              onClick={() => addToCart(product, quantity)}
            >
              Add to Cart
            </button>
            <button
              type="button"
              className={`add-to-wishlist-btn ${wishlisted ? 'wishlisted' : ''}`}
              id="add-to-wishlist-btn"
              onClick={() => toggleWishlist(product)}
            >
              {wishlisted ? '♥ In Wishlist' : 'Add to Wishlist'}
            </button>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="related-products">
          <h2>Related Products</h2>
          <ProductCarousel
            products={relatedProducts}
            layout="carousel"
            cardProps={{ showReviewsCount: false, showDiscount: false }}
          />
        </section>
      )}

      <CustomerReviews product={product} />
    </>
  );
}
