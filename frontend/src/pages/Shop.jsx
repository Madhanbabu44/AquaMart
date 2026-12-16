
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import api from "../services/api";
import ProductCard from "../components/ProductCard";
import { Box, Button, Container, Grid, MenuItem, TextField, Typography } from "@mui/material";

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const category = searchParams.get("category") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );
  const [debouncedSearch, setDebouncedSearch] = useState(
    searchParams.get("search") || ""
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get("/categories");

        const categoryData = response.data.data;

        setCategories(
          Array.isArray(categoryData)
            ? categoryData
            : categoryData?.categories || []
        );
      } catch (err) {
        console.error("Category loading failed:", err);
        setCategories([]);
      }
    };

    fetchCategories();
  }, []);

  // Fetch Products
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const params = {
          page,
          limit: 8,
          sort,
        };

        if (debouncedSearch.trim()) {
          params.search = debouncedSearch.trim();
        }

        if (category) {
          params.category = category;
        }

        const response = await api.get("/products", {
          params,
        });

        const result = response.data.data;

        setProducts(result.products || []);
        setPagination(result.pagination || {});

        setSearchParams({
          ...(debouncedSearch.trim()
            ? { search: debouncedSearch.trim() }
            : {}),
          ...(category ? { category } : {}),
          sort,
          page: String(page),
        });
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load products."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [debouncedSearch, category, sort, page, setSearchParams]);

  const updateQueryParams = (overrides = {}) => {
    const nextSearch = overrides.search !== undefined ? overrides.search : debouncedSearch;
    const nextCategory = overrides.category !== undefined ? overrides.category : category;
    const nextSort = overrides.sort !== undefined ? overrides.sort : sort;
    const nextPage = overrides.page !== undefined ? overrides.page : page;

    setSearchParams({
      ...(nextSearch.trim() ? { search: nextSearch.trim() } : {}),
      ...(nextCategory ? { category: nextCategory } : {}),
      sort: nextSort,
      page: String(nextPage),
    });
  };

  // Search
  const handleSearch = (value) => {
    setSearch(value);
    if (page !== 1) {
      updateQueryParams({ search: value, page: 1 });
    }
  };

  // Category Filter
  const handleCategory = (value) => {
    updateQueryParams({ category: value, page: 1 });
  };

  // Sorting
  const handleSort = (value) => {
    updateQueryParams({ sort: value, page: 1 });
  };

  // Clear Filters
  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setSearchParams({ sort: "newest", page: "1" });
  };

  return (
    <Container maxWidth="xl" component="main" sx={{ py: { xs: 5, md: 8 }, minHeight: "70vh" }}>
      <Box sx={{ textAlign: "center", mb: 4 }}>
        <Typography sx={{ color: "#bc7042", fontWeight: 800, letterSpacing: 2, fontSize: 10 }}>OUR SEAFOOD COLLECTION</Typography>
        <Typography component="h1" sx={{ mt: 1, fontSize: { xs: 29, md: 42 }, fontWeight: 900 }}>Shop Fresh Seafood</Typography>
        <Typography sx={{ mt: 1, color: "text.secondary" }}>Explore our collection of quality seafood products.</Typography>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.5fr 1fr 1fr" }, gap: 1.5, mb: 3, p: 1.25, bgcolor: "white", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
        <TextField type="search" fullWidth placeholder="Search fish and seafood..." value={search} onChange={(e) => handleSearch(e.target.value)} />
        <TextField select fullWidth value={category} onChange={(e) => handleCategory(e.target.value)}>
          <MenuItem value="">All Categories</MenuItem>
          {categories.map((item) => <MenuItem value={item._id} key={item._id}>{item.name}</MenuItem>)}
        </TextField>
        <TextField select fullWidth value={sort} onChange={(e) => handleSort(e.target.value)}>
          <MenuItem value="newest">Newest First</MenuItem>
          <MenuItem value="oldest">Oldest First</MenuItem>
          <MenuItem value="price_low">Price: Low to High</MenuItem>
          <MenuItem value="price_high">Price: High to Low</MenuItem>
          <MenuItem value="name_asc">Name: A to Z</MenuItem>
          <MenuItem value="name_desc">Name: Z to A</MenuItem>
        </TextField>
      </Box>

      {loading ? (
        <Typography align="center" sx={{ py: 6 }}>Loading products...</Typography>
      ) : error ? (
        <Typography align="center" color="error" sx={{ py: 6 }}>{error}</Typography>
      ) : products.length > 0 ? (
        <>
          <Typography sx={{ mb: 2, color: "text.secondary", fontSize: 13 }}>Showing {products.length} products</Typography>
          <Grid container spacing={2}>
            {products.map((product) => (
              <Grid size={{ xs: 6, sm: 4, md: 3 }} key={product._id}>
                <ProductCard product={product} />
              </Grid>
            ))}
          </Grid>
          <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 2, mt: 4 }}>
            <Button variant="outlined" disabled={page <= 1} onClick={() => updateQueryParams({ page: page - 1 })}>Previous</Button>
            <Typography variant="body2">Page {pagination.page || page} of {pagination.pages || 1}</Typography>
            <Button variant="outlined" disabled={!pagination.pages || page >= pagination.pages} onClick={() => updateQueryParams({ page: page + 1 })}>Next</Button>
          </Box>
        </>
      ) : (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <Typography variant="h6" fontWeight={800}>No products found</Typography>
          <Typography sx={{ mt: 1, mb: 3, color: "text.secondary" }}>Try changing your search or category filter.</Typography>
          <Button variant="contained" onClick={clearFilters}>Clear Filters</Button>
        </Box>
      )}
    </Container>
  );
}

export default Shop;
