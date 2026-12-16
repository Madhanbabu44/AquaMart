import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { Refresh } from "@mui/icons-material";
import api from "../services/api";

function AdminActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalLogs: 0,
  });
  const [filters, setFilters] = useState({ module: "", startDate: "", endDate: "" });
  const [appliedFilters, setAppliedFilters] = useState({ module: "", startDate: "", endDate: "" });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = { page, limit: 10 };
      Object.entries(appliedFilters).forEach(([key, value]) => {
        if (value) params[key] = value;
      });
      const response = await api.get("/activity-logs", { params });
      const result = response.data.data;
      setLogs(result?.logs || []);
      setPagination(result?.pagination || { currentPage: 1, totalPages: 1, totalLogs: 0 });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load activity logs");
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = (e) => {
    e.preventDefault();
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      setError("Start date cannot be after end date.");
      return;
    }
    setError("");
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    const emptyFilters = { module: "", startDate: "", endDate: "" };
    setFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setPage(1);
    setError("");
  };

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActionLabel = (action) =>
    action?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase()) ||
    "Activity";

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, mb: 3, flexWrap: "wrap" }}>
        <Box>
          <Typography sx={{ color: "primary.main", fontSize: 10, fontWeight: 800, letterSpacing: 1.8 }}>ADMINISTRATION</Typography>
          <Typography component="h1" sx={{ mt: 0.75, fontSize: { xs: 26, md: 32 }, fontWeight: 900 }}>Activity Logs</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary" }}>Monitor and review administrative activities across your AquaMart platform.</Typography>
        </Box>
        <Button variant="outlined" startIcon={<Refresh />} onClick={fetchLogs} disabled={loading}>Refresh</Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[["Total Activities", pagination.totalLogs || 0], ["Current Page", pagination.currentPage || 1], ["Total Pages", pagination.totalPages || 1]].map(([label, value]) => (
          <Grid size={{ xs: 12, sm: 4 }} key={label}>
            <Paper elevation={0} sx={{ p: 2.5, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
              <Typography color="text.secondary" fontSize={13}>{label}</Typography>
              <Typography sx={{ mt: 1, fontSize: 28, fontWeight: 900 }}>{value}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper component="form" onSubmit={handleApplyFilters} elevation={0} sx={{ p: { xs: 2, md: 2.5 }, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <Typography component="h2" sx={{ fontSize: 18, fontWeight: 900 }}>Filter Activities</Typography>
        <Typography sx={{ mt: 0.5, mb: 2, color: "text.secondary", fontSize: 13 }}>Find activities by module and date.</Typography>
        <Grid container spacing={1.5} alignItems="center">
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth select label="Module" name="module" value={filters.module} onChange={handleFilterChange}>
              <MenuItem value="">All Modules</MenuItem>
              {["product", "category", "order", "inventory", "user", "system"].map((module) => (
                <MenuItem key={module} value={module}>{module[0].toUpperCase() + module.slice(1)}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth type="date" label="Start Date" name="startDate" value={filters.startDate} onChange={handleFilterChange} InputLabelProps={{ shrink: true }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField fullWidth type="date" label="End Date" name="endDate" value={filters.endDate} onChange={handleFilterChange} inputProps={{ min: filters.startDate || undefined }} InputLabelProps={{ shrink: true }} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Button type="submit" variant="contained" disabled={loading}>Apply Filters</Button>
              <Button type="button" variant="outlined" onClick={handleResetFilters}>Reset</Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 3, overflow: "hidden" }}>
        <Box sx={{ p: { xs: 2, md: 2.5 } }}>
          <Typography component="h2" sx={{ fontSize: 18, fontWeight: 900 }}>Recent Activities</Typography>
          <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 13 }}>Showing {logs.length} activities on this page</Typography>
        </Box>
        {error && <Alert severity="error" sx={{ mx: 2, mb: 2 }}>{error}</Alert>}
        {loading ? (
          <Typography align="center" sx={{ py: 5 }}>Loading activities...</Typography>
        ) : logs.length === 0 ? (
          <Typography align="center" sx={{ py: 5, color: "text.secondary" }}>No activity logs found.</Typography>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow>{["Activity", "Admin", "Module", "Target", "IP Address", "Date & Time"].map((heading) => <TableCell key={heading} sx={{ fontWeight: 800 }}>{heading}</TableCell>)}</TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log._id} hover>
                    <TableCell sx={{ minWidth: 200 }}>
                      <Typography component={Link} to={`/admin/activity-logs/${log._id}`} sx={{ color: "primary.main", fontWeight: 800, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                        {getActionLabel(log.action)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">{log.description}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontWeight: 700 }}>{log.user?.name || "Unknown User"}</Typography>
                      <Typography variant="caption" color="text.secondary">{log.user?.email || "-"}</Typography>
                    </TableCell>
                    <TableCell><Chip size="small" variant="outlined" label={log.module || "system"} /></TableCell>
                    <TableCell>{log.targetName || "-"}</TableCell>
                    <TableCell>{log.ipAddress || "-"}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(log.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        {!loading && logs.length > 0 && (
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, p: 2, borderTop: "1px solid", borderColor: "divider", flexWrap: "wrap" }}>
            <Typography variant="body2" color="text.secondary">Page {pagination.currentPage || page} of {pagination.totalPages || 1}</Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              <Button variant="outlined" size="small" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page <= 1}>Previous</Button>
              <Button variant="outlined" size="small" onClick={() => setPage((prev) => prev + 1)} disabled={page >= (pagination.totalPages || 1)}>Next</Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Container>
  );
}

export default AdminActivityLogs;
