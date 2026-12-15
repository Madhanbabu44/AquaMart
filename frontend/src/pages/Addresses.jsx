
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

const initialForm = {
  fullName: "",
  phone: "",
  addressLine: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

function Addresses() {
  const [addresses, setAddresses] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/addresses");
      const data = response.data?.data;

      setAddresses(
        Array.isArray(data) ? data : data?.addresses || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load addresses."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!/^[0-9]{10}$/.test(formData.phone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (!/^[0-9]{6}$/.test(formData.pincode)) {
      setError("Enter a valid 6-digit pincode.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await api.put(`/addresses/${editingId}`, formData);
        setSuccess("Address updated successfully.");
      } else {
        await api.post("/addresses", formData);
        setSuccess("Address added successfully.");
      }

      resetForm();
      await fetchAddresses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save address."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (address) => {
    setEditingId(address._id);

    setFormData({
      fullName: address.fullName || "",
      phone: address.phone || "",
      addressLine: address.addressLine || "",
      landmark: address.landmark || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
      isDefault: Boolean(address.isDefault),
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (addressId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/addresses/${addressId}`);

      setSuccess("Address deleted successfully.");
      await fetchAddresses();

      if (editingId === addressId) {
        resetForm();
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete address."
      );
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      setError("");
      setSuccess("");

      await api.patch(`/addresses/${addressId}/default`);

      setSuccess("Default address updated.");
      await fetchAddresses();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update default address."
      );
    }
  };

  return (
    <main className="addresses-page">
      <div className="container">

        <div className="addresses-header">
          <div>
            <p className="addresses-subtitle">MY ACCOUNT</p>
            <h1>My Addresses</h1>
            <p>Manage your delivery addresses.</p>
          </div>

          <span className="address-count">
            {addresses.length} Saved
          </span>
        </div>

        {error && (
          <div className="address-alert address-error">
            {error}
          </div>
        )}

        {success && (
          <div className="address-alert address-success">
            {success}
          </div>
        )}

        {/* ADDRESS FORM */}
        <section className="address-form-card">
          <h2>
            {editingId ? "Edit Address" : "Add New Address"}
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="address-form-grid">

              <div className="address-field">
                <label>Full Name *</label>
                <input
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  required
                  minLength={2}
                  maxLength={50}
                />
              </div>

              <div className="address-field">
                <label>Phone Number *</label>
                <input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="10-digit phone number"
                  inputMode="numeric"
                  maxLength={10}
                  required
                />
              </div>

              <div className="address-field address-full-width">
                <label>Address *</label>
                <textarea
                  name="addressLine"
                  value={formData.addressLine}
                  onChange={handleChange}
                  placeholder="House number, street, area"
                  required
                  rows={3}
                />
              </div>

              <div className="address-field">
                <label>Landmark</label>
                <input
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleChange}
                  placeholder="Nearby landmark"
                />
              </div>

              <div className="address-field">
                <label>City *</label>
                <input
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Enter city"
                  required
                />
              </div>

              <div className="address-field">
                <label>State *</label>
                <input
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  placeholder="Enter state"
                  required
                />
              </div>

              <div className="address-field">
                <label>Pincode *</label>
                <input
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="6-digit pincode"
                  inputMode="numeric"
                  maxLength={6}
                  required
                />
              </div>

            </div>

            <label className="address-default-checkbox">
              <input
                type="checkbox"
                name="isDefault"
                checked={formData.isDefault}
                onChange={handleChange}
              />
              Set as default address
            </label>

            <div className="address-form-actions">
              <button
                type="submit"
                className="address-primary-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Address"
                  : "Save Address"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="address-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* SAVED ADDRESSES */}
        <section className="saved-addresses-section">
          <h2>Saved Addresses</h2>

          {loading ? (
            <p>Loading addresses...</p>
          ) : addresses.length === 0 ? (
            <div className="address-empty">
              <h3>No saved addresses</h3>
              <p>Add your first delivery address above.</p>
            </div>
          ) : (
            <div className="saved-address-grid">
              {addresses.map((address) => (
                <article
                  className="saved-address-card"
                  key={address._id}
                >
                  <div className="saved-address-top">
                    <h3>{address.fullName}</h3>

                    {address.isDefault && (
                      <span className="default-address-badge">
                        Default
                      </span>
                    )}
                  </div>

                  <p>{address.phone}</p>
                  <p>{address.addressLine}</p>

                  {address.landmark && (
                    <p>Landmark: {address.landmark}</p>
                  )}

                  <p>
                    {address.city}, {address.state} - {address.pincode}
                  </p>

                  <div className="saved-address-actions">
                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(address._id)}
                      >
                        Set Default
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleEdit(address)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="address-delete-btn"
                      onClick={() => handleDelete(address._id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}

export default Addresses;
