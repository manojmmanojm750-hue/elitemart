import { ProductCard } from './ProductCard';

export function ProductCarousel({
  products,
  layout = 'carousel',
  cardProps = {},
}) {
  const containerClass = layout === 'grid' ? 'deal-grid' : 'product-carousel';

  return (
    <div className={containerClass}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} {...cardProps} />
      ))}
    </div>
  );
}
