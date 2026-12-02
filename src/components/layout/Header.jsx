import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { CATEGORIES } from '../../data/categories';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useUser } from '../../context/UserContext';
import { useAuth } from '../../context/AuthContext';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { profile } = useUser();
  const { user, isAuthenticated, signOut } = useAuth();

  const urlSearch = searchParams.get('search') || '';
  const activeCategory = searchParams.get('category') || '';
  const [query, setQuery] = useState(urlSearch);

  useEffect(() => {
    if (location.pathname === '/products') {
      setQuery(urlSearch);
    }
  }, [location.pathname, urlSearch]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/products');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    if (location.pathname === '/profile' || location.pathname === '/checkout') {
      navigate('/');
    }
  };

  const currentPath = `${location.pathname}${location.search}`;
  const displayName = profile.firstName || user?.firstName || 'Account';
  const avatarUrl = profile.avatarUrl || user?.avatarUrl;

  return (
    <header>
      <div className="header-top">
        <div className="logo">
          <Link to="/">
            <img src="/images/Elite-mart.png" alt="Elite Mart" />
          </Link>
        </div>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search for products..."
            id="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" id="search-btn">
            Search
          </button>
        </form>

        <div className="header-actions">
          {isAuthenticated ? (
            <div className="header-user-group">
              {avatarUrl && (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="header-avatar"
                  referrerPolicy="no-referrer"
                />
              )}
              <Link to="/profile" className="account-link">
                Hello, {displayName}
              </Link>
              <button
                type="button"
                className="signout-link-btn"
                onClick={handleSignOut}
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to={`/login?redirect=${encodeURIComponent(
                location.pathname === '/login' ? '/profile' : currentPath
              )}`}
              className="account-link"
            >
              Hello, Sign in
            </Link>
          )}

          <Link to="/cart" className="cart-link" aria-label="Shopping Cart">
            <span id="cart-count" className="cart-count">
              {cartCount}
            </span>
            <i className="fas fa-shopping-cart cart-icon" />
          </Link>
          <Link to="/wishlist" className="wishlist-link" aria-label="Wishlist">
            <span id="wishlist-count" className="wishlist-count">
              {wishlistCount}
            </span>
            <i className="fas fa-heart wishlist-icon" />
          </Link>
        </div>
      </div>

      <nav className="main-nav" aria-label="Product Categories">
        <ul>
          {CATEGORIES.map((cat) => {
            const isActive =
              location.pathname === '/products' && activeCategory === cat.slug;
            return (
              <li key={cat.slug}>
                <Link
                  to={`/products?category=${cat.slug}`}
                  className={isActive ? 'active' : undefined}
                >
                  {cat.navLabel || cat.label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              to="/wishlist"
              className={location.pathname === '/wishlist' ? 'active' : undefined}
            >
              Wishlist
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
