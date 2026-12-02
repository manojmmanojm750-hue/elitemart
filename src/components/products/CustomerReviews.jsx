import { DEFAULT_REVIEWS } from '../../data/mockReviews';

export function CustomerReviews({ product }) {
  const reviews = DEFAULT_REVIEWS;
  const averageRating = product?.rating ??
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  const totalCount = product?.reviews ?? reviews.length;
  const filledStars = Math.max(0, Math.min(5, Math.floor(averageRating)));

  return (
    <section className="customer-reviews">
      <h2>Customer Reviews</h2>
      <div className="reviews-summary">
        <div className="rating-overview">
          <div className="average-rating">{Number(averageRating).toFixed(1)}</div>
          <div className="stars">
            {'★'.repeat(filledStars)}
            {'☆'.repeat(5 - filledStars)}
          </div>
          <div className="total-reviews">{totalCount} reviews</div>
        </div>
        <div className="rating-breakdown">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = reviews.filter((r) => r.rating === stars).length;
            const percentage = (count / reviews.length) * 100;
            return (
              <div key={stars} className="rating-bar">
                <span>{stars}★</span>
                <div className="bar">
                  <div className="fill" style={{ width: `${percentage}%` }} />
                </div>
                <span>{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="reviews-list">
        {reviews.map((review) => (
          <div key={review.id} className="review-item">
            <div className="review-header">
              <div className="reviewer-name">{review.user}</div>
              <div className="review-rating">
                {'★'.repeat(review.rating)}
                {'☆'.repeat(5 - review.rating)}
              </div>
            </div>
            <div className="review-date">
              {new Date(review.date).toLocaleDateString()}
            </div>
            <div className="review-text">{review.text}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
