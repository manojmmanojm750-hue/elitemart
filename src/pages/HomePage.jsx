import { useMemo } from 'react';
import { useProducts } from '../context/ProductsContext';
import { HeroSection } from '../components/home/HeroSection';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { ProductCarousel } from '../components/common/ProductCarousel';

export function HomePage() {
  const { products, loading, error } = useProducts();

  const featuredProducts = useMemo(() => products.slice(0, 8), [products]);
  const todaysDeals = useMemo(
    () =>
      products
        .filter((product) => product.originalPrice > product.price)
        .slice(0, 6),
    [products]
  );

  return (
    <>
      <HeroSection />
      <CategoryGrid />

      <section className="featured-products">
        <h2>Featured Products</h2>
        {loading ? (
          <div className="page-status">Loading products...</div>
        ) : error ? (
          <div className="page-status">{error}</div>
        ) : (
          <ProductCarousel
            products={featuredProducts}
            layout="carousel"
            cardProps={{ showReviewsCount: true, showDiscount: true }}
          />
        )}
      </section>

      <section className="deals">
        <h2>Today&apos;s Deals</h2>
        {!loading && !error && (
          <ProductCarousel
            products={todaysDeals}
            layout="grid"
            cardProps={{ showReviewsCount: true, showDiscount: true }}
          />
        )}
      </section>
    </>
  );
}
