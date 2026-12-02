export function QuantitySelector({ value, min = 1, max = 99, onChange }) {
  const handleDecrease = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrease = () => {
    if (value < max) {
      onChange(value + 1);
    }
  };

  const handleInputChange = (e) => {
    const parsed = parseInt(e.target.value, 10);
    if (Number.isNaN(parsed)) {
      onChange(min);
      return;
    }
    onChange(Math.max(min, Math.min(max, parsed)));
  };

  return (
    <div className="quantity-selector">
      <button
        type="button"
        className="quantity-btn"
        onClick={handleDecrease}
        aria-label="Decrease quantity"
      >
        -
      </button>
      <input
        type="number"
        className="quantity-input-field"
        value={value}
        min={min}
        max={max}
        onChange={handleInputChange}
        aria-label="Quantity"
      />
      <button
        type="button"
        className="quantity-btn"
        onClick={handleIncrease}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
