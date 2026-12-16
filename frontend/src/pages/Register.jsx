import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Alert, Box, Button, Container, Paper, TextField, Typography } from "@mui/material";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const registrationData = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
      };

      await register(registrationData);

      navigate("/shop", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: "75vh", display: "grid", placeItems: "center", py: 8, background: "linear-gradient(135deg, #0b192c 0%, #0f2942 55%, #0c4a6e 100%)" }}>
      <Container maxWidth="xs">
        <Paper elevation={0} sx={{ p: { xs: 3, sm: 4 }, border: "1px solid", borderColor: "divider", borderRadius: 4, boxShadow: 8 }}>
          <Typography component={Link} to="/" sx={{ display: "block", mb: 3, textAlign: "center", color: "primary.dark", fontSize: 24, fontWeight: 900, textDecoration: "none" }}>AquaMart</Typography>
          <Typography component="h1" align="center" sx={{ mb: 1, fontSize: 28, fontWeight: 900 }}>Create Account</Typography>
          <Typography align="center" sx={{ mb: 3, color: "text.secondary", fontSize: 14 }}>Join AquaMart and start shopping fresh seafood.</Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField fullWidth required name="name" label="Full Name" value={formData.name} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth required type="email" name="email" label="Email Address" value={formData.email} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth required type="password" name="password" label="Password" inputProps={{ minLength: 8 }} value={formData.password} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth required type="password" name="confirmPassword" label="Confirm Password" value={formData.confirmPassword} onChange={handleChange} sx={{ mb: 2.5 }} />
            <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>{loading ? "Creating Account..." : "Create Account"}</Button>
          </Box>
          <Typography align="center" sx={{ mt: 3, color: "text.secondary", fontSize: 14 }}>
            Already have an account? <Typography component={Link} to="/login" sx={{ color: "primary.main", fontWeight: 800, textDecoration: "none" }}>Login</Typography>
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}

export default Register;