import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Avatar, Box, Button, Container, Paper, TextField, Typography } from "@mui/material";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function Profile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: "", phone: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await api.get("/auth/me");
        const profile = response.data.data;
        setFormData({ name: profile.name || "", phone: profile.phone || "" });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleChange = (event) => setFormData((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      setSaving(true);
      const response = await api.patch("/auth/me", formData);
      setSuccess("Profile updated successfully!");
      if (updateUser && response.data?.data?.user) {
        updateUser(response.data.data.user);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 5, md: 8 } }}>
      <Typography sx={{ color: "primary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>MY ACCOUNT</Typography>
      <Typography component="h1" sx={{ mt: 1, mb: 3, fontSize: { xs: 29, md: 38 }, fontWeight: 900 }}>My Profile</Typography>
      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4 }, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        {loading ? <Typography align="center">Loading profile...</Typography> : (
          <Box component="form" onSubmit={handleSubmit}>
            <Avatar sx={{ width: 72, height: 72, mb: 2, bgcolor: "primary.main", fontSize: 28, fontWeight: 900 }}>{formData.name?.charAt(0)?.toUpperCase() || "U"}</Avatar>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
            <TextField fullWidth required name="name" label="Full Name" value={formData.name} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth label="Email Address" value={user?.email || ""} disabled sx={{ mb: 2 }} />
            <TextField fullWidth name="phone" label="Phone Number" inputProps={{ maxLength: 10 }} value={formData.phone} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth label="Account Type" value={user?.role || "customer"} disabled sx={{ mb: 3 }} />
            <Button type="submit" variant="contained" fullWidth disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
            <Button fullWidth sx={{ mt: 1 }} onClick={() => navigate("/")}>Back to Home</Button>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

export default Profile;
