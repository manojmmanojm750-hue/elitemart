import { CATEGORIES } from '../../data/categories';

export function FilterSidebar({
  category,
  minPrice,
  maxPrice,
  minRating,
  onCategoryChange,
  onMinPriceChange,
  onMaxPriceChange,
  onRatingChange,
  onApply,
  onReset,
}) {
  return (
    <aside className="filters">
      <h3>Filters</h3>

      <div className="filter-section">
        <h4>Category</h4>
        <select
          id="category-filter"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.navLabel || cat.label}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-section">
        <h4>Price Range</h4>
        <input
          type="range"
          id="price-min"
          min="0"
          max="250000"
          value={minPrice}
          onChange={(e) => {
            const nextMin = Number(e.target.value);
            onMinPriceChange(Math.min(nextMin, maxPrice));
          }}
        />
        <input
          type="range"
          id="price-max"
          min="0"
          max="250000"
          value={maxPrice}
          onChange={(e) => {
            const nextMax = Number(e.target.value);
            onMaxPriceChange(Math.max(nextMax, minPrice));
          }}
        />
        <span id="price-range-display">
          ${minPrice} - ${maxPrice}
        </span>
      </div>

      <div className="filter-section">
        <h4>Rating</h4>
        <select
          id="rating-filter"
          value={minRating}
          onChange={(e) => onRatingChange(e.target.value)}
        >
          <option value="">All Ratings</option>
          <option value="4">4+ Stars</option>
          <option value="3">3+ Stars</option>
          <option value="2">2+ Stars</option>
        </select>
      </div>

      <div className="filter-actions">
        <button type="button" id="apply-filters" onClick={onApply}>
          Apply Filters
        </button>
        <button type="button" className="reset-filters-btn" onClick={onReset}>
          Reset Filters
        </button>
      </div>
    </aside>
  );
}
