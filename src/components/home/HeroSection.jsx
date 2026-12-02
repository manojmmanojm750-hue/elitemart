export function HeroSection() {
  return (
    <section className="welcome-section">
      <div className="welcome-content">
        <h1 className="welcome-title">
          Welcome to <span className="elite-text">Elite Mart</span>
        </h1>
        <p className="welcome-subtitle">
          Discover premium products with exceptional quality and service
        </p>
        <div className="welcome-features">
          <div className="feature-item">
            <i className="fas fa-shipping-fast" />
            <span>Free Shipping</span>
          </div>
          <div className="feature-item">
            <i className="fas fa-shield-alt" />
            <span>Secure Payment</span>
          </div>
          <div className="feature-item">
            <i className="fas fa-headset" />
            <span>24/7 Support</span>
          </div>
          <div className="feature-item">
            <i className="fas fa-undo" />
            <span>Easy Returns</span>
          </div>
        </div>
        <a href="#categories" className="cta-button">
          Start Shopping
        </a>
      </div>
    </section>
  );
}
