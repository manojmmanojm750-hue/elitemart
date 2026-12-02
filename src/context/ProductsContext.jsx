import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ProductsContext = createContext(null);

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchProducts() {
      try {
        setLoading(true);
        const response = await fetch('/data/products.json');
        if (!response.ok) {
          throw new Error(`Failed to load products (${response.status})`);
        }
        const data = await response.json();
        if (!cancelled) {
          setProducts(data);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error loading products:', err);
          setError(err.message || 'Unable to load products');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  const getProductById = useCallback(
    (id) => products.find((product) => product.id === Number(id)),
    [products]
  );

  const getRelatedProducts = useCallback(
    (product, limit = 6) => {
      if (!product) return [];
      return products
        .filter((p) => p.category === product.category && p.id !== product.id)
        .slice(0, limit);
    },
    [products]
  );

  return (
    <ProductsContext.Provider
      value={{ products, loading, error, getProductById, getRelatedProducts }}
    >
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) {
    throw new Error('useProducts must be used within a ProductsProvider');
  }
  return ctx;
}
