import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Avatar, Box, Button, Container, Divider, Paper, Typography } from "@mui/material";

function Account() {
  const { user } = useAuth();

  return (
    <Container maxWidth="md" sx={{ py: { xs: 5, md: 8 }, minHeight: "65vh" }}>
      <Typography sx={{ color: "primary.main", fontWeight: 800, letterSpacing: 1.8, fontSize: 10 }}>MY AQUAMART ACCOUNT</Typography>
      <Typography component="h1" sx={{ mt: 1, mb: 3, fontSize: { xs: 29, md: 38 }, fontWeight: 900 }}>Welcome, {user?.name}</Typography>
      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4 }, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3 }}>
          <Avatar sx={{ width: 56, height: 56, bgcolor: "primary.main", fontWeight: 900 }}>{user?.name?.charAt(0)?.toUpperCase() || "U"}</Avatar>
          <Typography variant="h6" fontWeight={900}>Profile Information</Typography>
        </Box>
        {[["Name", user?.name], ["Email", user?.email], ["Role", user?.role]].map(([label, value]) => (
          <Box key={label}><Box sx={{ display: "flex", justifyContent: "space-between", py: 1.5 }}><Typography color="text.secondary">{label}</Typography><Typography fontWeight={800}>{value}</Typography></Box><Divider /></Box>
        ))}
        <Button component={Link} to="/shop" variant="contained" sx={{ mt: 3 }}>Continue Shopping</Button>
      </Paper>
    </Container>
  );
}

export default Account;