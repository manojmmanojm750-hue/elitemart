export function RatingStars({ rating = 0, showReviews, reviewsCount }) {
  const filledCount = Math.max(0, Math.min(5, Math.floor(rating)));
  const stars = '★'.repeat(filledCount) + '☆'.repeat(5 - filledCount);

  return (
    <div className="rating" aria-label={`Rated ${rating} out of 5`}>
      <span>{stars}</span>
      {showReviews && <span> ({reviewsCount ?? 0})</span>}
    </div>
  );
}
