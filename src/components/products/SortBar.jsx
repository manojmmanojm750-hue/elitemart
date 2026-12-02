export function SortBar({ totalResults, searchQuery, onClearSearch, sortBy, onSortChange }) {
  return (
    <div className="sort-bar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span id="results-count">{totalResults} results</span>
        {searchQuery && (
          <span className="search-pill">
            Search: &ldquo;{searchQuery}&rdquo;
            <button type="button" onClick={onClearSearch} aria-label="Clear search">
              &times;
            </button>
          </span>
        )}
      </div>
      <select
        id="sort-by"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        aria-label="Sort products"
      >
        <option value="relevance">Relevance</option>
        <option value="price-low">Price: Low to High</option>
        <option value="price-high">Price: High to Low</option>
        <option value="rating">Highest Rated</option>
        <option value="newest">Newest</option>
      </select>
    </div>
  );
}
