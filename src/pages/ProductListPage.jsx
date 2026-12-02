import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { filterAndSortProducts } from '../utils/productFilters';
import { FilterSidebar } from '../components/products/FilterSidebar';
import { SortBar } from '../components/products/SortBar';
import { ProductCard } from '../components/common/ProductCard';
import { Pagination } from '../components/products/Pagination';
import { EmptyState } from '../components/common/EmptyState';

const ITEMS_PER_PAGE = 12;
const MAX_PRICE = 250000;

export function ProductListPage() {
  const { products, loading, error } = useProducts();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlCategory = searchParams.get('category') || '';
  const urlSearch = searchParams.get('search') || '';

  // Draft controls in sidebar
  const [draftCategory, setDraftCategory] = useState(urlCategory);
  const [draftMinPrice, setDraftMinPrice] = useState(0);
  const [draftMaxPrice, setDraftMaxPrice] = useState(MAX_PRICE);
  const [draftRating, setDraftRating] = useState('');

  // Applied filters
  const [appliedFilters, setAppliedFilters] = useState({
    minPrice: 0,
    maxPrice: MAX_PRICE,
    minRating: 0,
  });
  const [sortBy, setSortBy] = useState('relevance');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setDraftCategory(urlCategory);
    setCurrentPage(1);
  }, [urlCategory, urlSearch]);

  const filteredProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        category: urlCategory,
        search: urlSearch,
        minPrice: appliedFilters.minPrice,
        maxPrice: appliedFilters.maxPrice,
        minRating: appliedFilters.minRating,
        sortBy,
      }),
    [products, urlCategory, urlSearch, appliedFilters, sortBy]
  );

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedProducts = useMemo(() => {
    const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredProducts, safePage]);

  const handleApplyFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    if (draftCategory) {
      nextParams.set('category', draftCategory);
    } else {
      nextParams.delete('category');
    }
    setSearchParams(nextParams);

    setAppliedFilters({
      minPrice: draftMinPrice,
      maxPrice: draftMaxPrice,
      minRating: Number(draftRating) || 0,
    });
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setDraftCategory('');
    setDraftMinPrice(0);
    setDraftMaxPrice(MAX_PRICE);
    setDraftRating('');
    setAppliedFilters({ minPrice: 0, maxPrice: MAX_PRICE, minRating: 0 });
    setSortBy('relevance');
    setCurrentPage(1);
    setSearchParams({});
  };

  const handleClearSearch = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('search');
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  const handleSortChange = (nextSort) => {
    setSortBy(nextSort);
    setCurrentPage(1);
  };

  return (
    <div className="product-list-container">
      <FilterSidebar
        category={draftCategory}
        minPrice={draftMinPrice}
        maxPrice={draftMaxPrice}
        minRating={draftRating}
        onCategoryChange={setDraftCategory}
        onMinPriceChange={setDraftMinPrice}
        onMaxPriceChange={setDraftMaxPrice}
        onRatingChange={setDraftRating}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      <div className="product-list-main">
        <SortBar
          totalResults={filteredProducts.length}
          searchQuery={urlSearch}
          onClearSearch={handleClearSearch}
          sortBy={sortBy}
          onSortChange={handleSortChange}
        />

        {loading ? (
          <div className="page-status">Loading products...</div>
        ) : error ? (
          <div className="page-status">{error}</div>
        ) : paginatedProducts.length === 0 ? (
          <EmptyState
            title="No products found"
            message="Try adjusting your category, price range, rating filter, or search query."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
          />
        ) : (
          <>
            <div className="product-grid" id="product-grid">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  showActions
                  showReviewsCount
                  showDiscount
                />
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={(page) => {
                setCurrentPage(page);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </>
        )}
      </div>
    </div>
  );
}
