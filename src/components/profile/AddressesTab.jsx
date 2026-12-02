import { useState } from 'react';
import { useUser } from '../../context/UserContext';
import { useNotification } from '../../context/NotificationContext';

export function AddressesTab() {
  const { addresses, addAddress, removeAddress } = useUser();
  const { showNotification } = useNotification();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    label: '',
    street: '',
    cityStateZip: '',
    country: 'United States',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.label.trim() || !form.street.trim() || !form.cityStateZip.trim()) {
      showNotification('Please fill in all address fields.', 'error');
      return;
    }
    addAddress(form);
    setForm({ label: '', street: '', cityStateZip: '', country: 'United States' });
    setShowForm(false);
    showNotification('Address added!', 'success');
  };

  return (
    <section className="profile-section">
      <h2>Addresses</h2>
      <div className="address-list">
        {addresses.map((address) => (
          <div key={address.id} className="address-card">
            <div>
              <h3>{address.label}</h3>
              <p>
                {address.street}
                <br />
                {address.cityStateZip}
                <br />
                {address.country}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                removeAddress(address.id);
                showNotification('Address removed', 'info');
              }}
            >
              Remove
            </button>
          </div>
        ))}

        {showForm ? (
          <form className="inline-add-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="addr-label">Label (e.g. Work, Home)</label>
              <input
                id="addr-label"
                type="text"
                value={form.label}
                onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="addr-street">Street Address</label>
              <input
                id="addr-street"
                type="text"
                value={form.street}
                onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="addr-city">City, State &amp; ZIP</label>
              <input
                id="addr-city"
                type="text"
                value={form.cityStateZip}
                onChange={(e) =>
                  setForm((p) => ({ ...p, cityStateZip: e.target.value }))
                }
                required
              />
            </div>
            <div className="inline-add-actions">
              <button type="submit" className="btn">
                Save Address
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={() => setShowForm(true)}
          >
            Add New Address
          </button>
        )}
      </div>
    </section>
  );
}
