import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../data/categories';

export function CategoryGrid() {
  return (
    <section className="categories" id="categories">
      <h2>Shop by Category</h2>
      <div className="category-grid">
        {CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            to={`/products?category=${category.slug}`}
            className="category-item"
          >
            <img src={category.image} alt={category.label} />
            <p>{category.label}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
