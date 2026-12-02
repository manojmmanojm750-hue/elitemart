export function filterAndSortProducts(
  products,
  { category = '', search = '', minPrice = 0, maxPrice = 250000, minRating = 0, sortBy = 'relevance' }
) {
  let result = [...products];

  if (category) {
    result = result.filter((product) => product.category === category);
  }

  if (search.trim()) {
    const query = search.trim().toLowerCase();
    result = result.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (product.brand && product.brand.toLowerCase().includes(query))
    );
  }

  result = result.filter(
    (product) => product.price >= minPrice && product.price <= maxPrice
  );

  if (minRating > 0) {
    result = result.filter((product) => product.rating >= minRating);
  }

  switch (sortBy) {
    case 'price-low':
      result.sort((a, b) => a.price - b.price);
      break;
    case 'price-high':
      result.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      result.sort((a, b) => b.rating - a.rating);
      break;
    case 'newest':
      result.sort((a, b) => b.id - a.id);
      break;
    default:
      break;
  }

  return result;
}
