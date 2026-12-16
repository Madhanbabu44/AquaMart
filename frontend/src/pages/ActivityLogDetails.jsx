import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Paper,
  Typography,
} from "@mui/material";
import { ArrowBack } from "@mui/icons-material";
import api from "../services/api";

function Detail({ label, value, mono = false }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography sx={{ mt: 0.25, fontWeight: 700, overflowWrap: "anywhere", fontFamily: mono ? "monospace" : "inherit" }}>
        {value || "-"}
      </Typography>
    </Box>
  );
}

function ActivityLogDetails() {
  const { id } = useParams();
  const [log, setLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    const fetchLog = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(`/activity-logs/${id}`);
        const result = response.data.data;
        if (isMounted) setLog(result?.log || result);
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || "Unable to load activity details.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchLog();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const getActionLabel = (action) =>
    action?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase()) ||
    "Activity";

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Paper elevation={0} sx={{ p: 5, textAlign: "center", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <Typography color="text.secondary">Loading activity details...</Typography>
        </Paper>
      </Container>
    );
  }

  if (error || !log) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error || "Activity not found."}</Alert>
        <Button component={Link} to="/admin/activity-logs" startIcon={<ArrowBack />}>Back to Activity Logs</Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button component={Link} to="/admin/activity-logs" startIcon={<ArrowBack />} sx={{ mb: 2 }}>
        Back to Activity Logs
      </Button>
      <Box sx={{ mb: 3 }}>
        <Typography component="h1" sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Activity Details</Typography>
        <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Complete audit information for this activity.</Typography>
      </Box>

      <Paper elevation={0} sx={{ p: { xs: 2, md: 3 }, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
          <Box>
            <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>ACTIVITY ACTION</Typography>
            <Typography component="h2" sx={{ mt: 0.5, fontSize: 22, fontWeight: 900 }}>{getActionLabel(log.action)}</Typography>
            <Typography sx={{ mt: 0.5, color: "text.secondary" }}>{log.description}</Typography>
          </Box>
          <Chip color="primary" variant="outlined" label={log.module || "system"} />
        </Box>

        <Divider sx={{ my: 3 }} />
        <Typography component="h3" sx={{ mb: 2, fontSize: 17, fontWeight: 900 }}>Administrator Information</Typography>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><Detail label="Admin Name" value={log.user?.name || "Unknown User"} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><Detail label="Email Address" value={log.user?.email} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><Detail label="Role" value={log.user?.role} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><Detail label="User ID" value={log.user?._id} mono /></Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Typography component="h3" sx={{ mb: 2, fontSize: 17, fontWeight: 900 }}>Target Information</Typography>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Target Name" value={log.targetName} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Target ID" value={log.targetId} mono /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Module" value={log.module} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="Action" value={log.action} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}><Detail label="IP Address" value={log.ipAddress} mono /></Grid>
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Typography component="h3" sx={{ mb: 2, fontSize: 17, fontWeight: 900 }}>Activity Timestamp</Typography>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6 }}><Detail label="Created At" value={formatDate(log.createdAt)} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><Detail label="Last Updated" value={formatDate(log.updatedAt)} /></Grid>
        </Grid>
      </Paper>
    </Container>
  );
}

export default ActivityLogDetails;
