import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  FormControlLabel,
  Grid,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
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
      setAddresses(Array.isArray(data) ? data : data?.addresses || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load addresses.");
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
      setError(err.response?.data?.message || "Unable to save address.");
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (addressId) => {
    const confirmed = window.confirm("Are you sure you want to delete this address?");
    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");
      await api.delete(`/addresses/${addressId}`);
      setSuccess("Address deleted successfully.");
      await fetchAddresses();
      if (editingId === addressId) resetForm();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete address.");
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
      setError(err.response?.data?.message || "Unable to update default address.");
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>MY ACCOUNT</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 28, md: 34 }, fontWeight: 900 }}>My Addresses</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Manage your delivery addresses.</Typography>
        </Box>
        <Chip color="primary" label={`${addresses.length} Saved`} />
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      <Paper component="section" elevation={0} sx={{ p: { xs: 2, md: 3 }, mb: 4, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography component="h2" sx={{ mb: 2, fontSize: 19, fontWeight: 900 }}>
          {editingId ? "Edit Address" : "Add New Address"}
        </Typography>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Full Name" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Enter full name" required inputProps={{ minLength: 2, maxLength: 50 }} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Phone Number" name="phone" value={formData.phone} onChange={handleChange} placeholder="10-digit phone number" inputProps={{ inputMode: "numeric", maxLength: 10 }} required />
            </Grid>
            <Grid size={12}>
              <TextField fullWidth multiline minRows={3} label="Address" name="addressLine" value={formData.addressLine} onChange={handleChange} placeholder="House number, street, area" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Landmark" name="landmark" value={formData.landmark} onChange={handleChange} placeholder="Nearby landmark" />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="City" name="city" value={formData.city} onChange={handleChange} placeholder="Enter city" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="State" name="state" value={formData.state} onChange={handleChange} placeholder="Enter state" required />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField fullWidth label="Pincode" name="pincode" value={formData.pincode} onChange={handleChange} placeholder="6-digit pincode" inputProps={{ inputMode: "numeric", maxLength: 6 }} required />
            </Grid>
          </Grid>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={<Checkbox name="isDefault" checked={formData.isDefault} onChange={handleChange} />}
            label="Set as default address"
          />
          <Box sx={{ display: "flex", gap: 1.5, mt: 1, flexWrap: "wrap" }}>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Update Address" : "Save Address"}
            </Button>
            {editingId && <Button type="button" variant="outlined" onClick={resetForm}>Cancel</Button>}
          </Box>
        </Box>
      </Paper>

      <Typography component="h2" sx={{ mb: 2, fontSize: 21, fontWeight: 900 }}>Saved Addresses</Typography>
      {loading ? (
        <Typography align="center" sx={{ py: 5 }}>Loading addresses...</Typography>
      ) : addresses.length === 0 ? (
        <Paper elevation={0} sx={{ p: 5, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <Typography variant="h6" fontWeight={800}>No saved addresses</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Add your first delivery address above.</Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {addresses.map((address) => (
            <Grid size={{ xs: 12, md: 6 }} key={address._id}>
              <Paper component="article" elevation={0} sx={{ height: "100%", p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
                  <Typography component="h3" sx={{ fontWeight: 900 }}>{address.fullName}</Typography>
                  {address.isDefault && <Chip size="small" color="success" label="Default" />}
                </Box>
                <Typography sx={{ mt: 1, color: "text.secondary" }}>{address.phone}</Typography>
                <Typography sx={{ mt: 1 }}>{address.addressLine}</Typography>
                {address.landmark && <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Landmark: {address.landmark}</Typography>}
                <Typography sx={{ mt: 0.5 }}>{address.city}, {address.state} - {address.pincode}</Typography>
                <Box sx={{ display: "flex", gap: 0.5, mt: 2, flexWrap: "wrap" }}>
                  {!address.isDefault && <Button size="small" onClick={() => handleSetDefault(address._id)}>Set Default</Button>}
                  <Button size="small" onClick={() => handleEdit(address)}>Edit</Button>
                  <Button size="small" color="error" onClick={() => handleDelete(address._id)}>Delete</Button>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
}

export default Addresses;
