
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/auth/me");

        const profile =
          response.data.data.user || response.data.data;

        setFormData({
          name: profile.name || "",
          phone: profile.phone || "",
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.name.trim()) {
      setError("Name is required.");
      return;
    }

    if (
      formData.phone &&
      !/^[0-9]{10}$/.test(formData.phone)
    ) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch("/auth/me", {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
      });

      const updatedUser =
        response.data.data.user;

      setFormData({
        name: updatedUser.name || "",
        phone: updatedUser.phone || "",
      });

      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="container profile-page">
        <p className="message">Loading profile...</p>
      </main>
    );
  }

  return (
    <main className="container profile-page">
      <div className="profile-heading">
        <span className="eyebrow">MY ACCOUNT</span>
        <h1>My Profile</h1>
        <p>Manage your personal account information.</p>
      </div>

      <div className="profile-card">
        <div className="profile-avatar">
          {formData.name.charAt(0).toUpperCase() || "U"}
        </div>

        <h2>{formData.name}</h2>
        <p>{user?.role || "Customer"}</p>

        <form onSubmit={handleSubmit}>
          <div className="profile-form-group">
            <label htmlFor="profile-name">
              Full Name
            </label>

            <input
              id="profile-name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              maxLength={50}
              required
            />
          </div>

          <div className="profile-form-group">
            <label>Email Address</label>

            <input
              type="email"
              value={user?.email || ""}
              readOnly
              disabled
            />

            <small>Email address cannot be changed here.</small>
          </div>

          <div className="profile-form-group">
            <label htmlFor="profile-phone">
              Phone Number
            </label>

            <input
              id="profile-phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter 10-digit phone number"
              maxLength={10}
            />
          </div>

          <div className="profile-form-group">
            <label>Account Type</label>

            <input
              type="text"
              value={user?.role || "customer"}
              readOnly
              disabled
            />
          </div>

          {error && (
            <p className="auth-error">{error}</p>
          )}

          {success && (
            <p className="success-message">{success}</p>
          )}

          <button
            type="submit"
            className="profile-save-btn"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        <button
          type="button"
          className="profile-back-btn"
          onClick={() => navigate("/")}
        >
          Back to Home
        </button>
      </div>
    </main>
  );
}

export default Profile;
