export function PaymentForm({
  paymentMethod,
  onMethodChange,
  cardValues,
  errors,
  onCardChange,
}) {
  return (
    <section className="payment-method">
      <h2>Payment Method</h2>
      <div className="payment-options">
        <label className="payment-option" htmlFor="credit-card">
          <input
            type="radio"
            id="credit-card"
            name="payment-method"
            value="credit-card"
            checked={paymentMethod === 'credit-card'}
            onChange={(e) => onMethodChange(e.target.value)}
          />
          Credit or Debit Card
        </label>
        <label className="payment-option" htmlFor="paypal">
          <input
            type="radio"
            id="paypal"
            name="payment-method"
            value="paypal"
            checked={paymentMethod === 'paypal'}
            onChange={(e) => onMethodChange(e.target.value)}
          />
          PayPal
        </label>
      </div>

      {paymentMethod === 'credit-card' && (
        <div className="card-details">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="card-number">Card Number</label>
              <input
                type="text"
                id="card-number"
                name="cardNumber"
                placeholder="1234 5678 9012 3456"
                value={cardValues.cardNumber}
                onChange={onCardChange}
              />
              {errors.cardNumber && (
                <p className="field-error">{errors.cardNumber}</p>
              )}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="expiry-date">Expiry Date</label>
              <input
                type="text"
                id="expiry-date"
                name="expiryDate"
                placeholder="MM/YY"
                value={cardValues.expiryDate}
                onChange={onCardChange}
              />
              {errors.expiryDate && (
                <p className="field-error">{errors.expiryDate}</p>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="cvv">CVV</label>
              <input
                type="text"
                id="cvv"
                name="cvv"
                placeholder="123"
                value={cardValues.cvv}
                onChange={onCardChange}
              />
              {errors.cvv && <p className="field-error">{errors.cvv}</p>}
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="card-name">Name on Card</label>
              <input
                type="text"
                id="card-name"
                name="cardName"
                value={cardValues.cardName}
                onChange={onCardChange}
              />
              {errors.cardName && (
                <p className="field-error">{errors.cardName}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
