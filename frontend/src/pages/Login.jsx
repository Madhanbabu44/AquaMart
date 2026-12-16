import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Alert, Box, Button, Container, Paper, TextField, Typography } from "@mui/material";

function Login() {
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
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

    if (!formData.email || !formData.password) {
      setError("Please enter email and password.");
      return;
    }

    try {
      setLoading(true);

      await login(formData.email, formData.password);

      const redirectTo = location.state?.from || "/shop";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Login failed. Please try again."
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
          <Typography component="h1" align="center" sx={{ mb: 1, fontSize: 28, fontWeight: 900 }}>Welcome Back!</Typography>
          <Typography align="center" sx={{ mb: 3, color: "text.secondary", fontSize: 14 }}>Login to continue shopping.</Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit}>
            <TextField fullWidth required type="email" name="email" label="Email Address" value={formData.email} onChange={handleChange} sx={{ mb: 2 }} />
            <TextField fullWidth required type="password" name="password" label="Password" value={formData.password} onChange={handleChange} sx={{ mb: 2.5 }} />
            <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </Button>
          </Box>
          <Typography align="center" sx={{ mt: 3, color: "text.secondary", fontSize: 14 }}>
            Don't have an account? <Typography component={Link} to="/register" sx={{ color: "primary.main", fontWeight: 800, textDecoration: "none" }}>Create Account</Typography>
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}

export default Login;