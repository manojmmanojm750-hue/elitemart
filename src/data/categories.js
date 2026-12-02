export const CATEGORIES = [
  { slug: 'electronics', label: 'Electronics', image: '/images/categories/electronics.png', icon: 'fa-laptop' },
  { slug: 'books', label: 'Books', image: '/images/categories/books.png', icon: 'fa-book' },
  { slug: 'clothing', label: 'Clothing', image: '/images/categories/clothing.png', icon: 'fa-tshirt' },
  { slug: 'home', label: 'Home & Kitchen', navLabel: 'Home', image: '/images/categories/home.png', icon: 'fa-home' },
  { slug: 'sports', label: 'Sports', image: '/images/categories/electronics.png', icon: 'fa-basketball-ball' },
  { slug: 'beauty', label: 'Beauty', image: '/images/categories/electronics.png', icon: 'fa-spa' },
  { slug: 'toys', label: 'Toys', image: '/images/categories/electronics.png', icon: 'fa-puzzle-piece' },
  { slug: 'jewelry', label: 'Jewelry', image: '/images/categories/electronics.png', icon: 'fa-gem' },
  { slug: 'furniture', label: 'Furniture', image: '/images/categories/electronics.png', icon: 'fa-couch' },
  { slug: 'health', label: 'Health', image: '/images/categories/electronics.png', icon: 'fa-heartbeat' },
  { slug: 'automotive', label: 'Automotive', image: '/images/categories/electronics.png', icon: 'fa-car' },
  { slug: 'music', label: 'Music', image: '/images/categories/electronics.png', icon: 'fa-music' },
  { slug: 'games', label: 'Games', image: '/images/categories/electronics.png', icon: 'fa-gamepad' },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((cat) => [cat.slug, cat])
);
