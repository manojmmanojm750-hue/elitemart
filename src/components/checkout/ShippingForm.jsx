export function ShippingForm({ values, errors, onChange }) {
  return (
    <section className="shipping-address">
      <h2>Shipping Address</h2>
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="full-name">Full Name</label>
          <input
            type="text"
            id="full-name"
            name="fullName"
            value={values.fullName}
            onChange={onChange}
            required
          />
          {errors.fullName && <p className="field-error">{errors.fullName}</p>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="address-line-1">Address Line 1</label>
          <input
            type="text"
            id="address-line-1"
            name="addressLine1"
            value={values.addressLine1}
            onChange={onChange}
            required
          />
          {errors.addressLine1 && (
            <p className="field-error">{errors.addressLine1}</p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="address-line-2">Address Line 2 (Optional)</label>
          <input
            type="text"
            id="address-line-2"
            name="addressLine2"
            value={values.addressLine2}
            onChange={onChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="city">City</label>
          <input
            type="text"
            id="city"
            name="city"
            value={values.city}
            onChange={onChange}
            required
          />
          {errors.city && <p className="field-error">{errors.city}</p>}
        </div>
        <div className="form-group">
          <label htmlFor="state">State/Province</label>
          <input
            type="text"
            id="state"
            name="state"
            value={values.state}
            onChange={onChange}
            required
          />
          {errors.state && <p className="field-error">{errors.state}</p>}
        </div>
        <div className="form-group">
          <label htmlFor="zip-code">ZIP Code</label>
          <input
            type="text"
            id="zip-code"
            name="zipCode"
            value={values.zipCode}
            onChange={onChange}
            required
          />
          {errors.zipCode && <p className="field-error">{errors.zipCode}</p>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="country">Country</label>
          <select
            id="country"
            name="country"
            value={values.country}
            onChange={onChange}
            required
          >
            <option value="US">United States</option>
            <option value="CA">Canada</option>
            <option value="UK">United Kingdom</option>
          </select>
        </div>
      </div>
    </section>
  );
}
