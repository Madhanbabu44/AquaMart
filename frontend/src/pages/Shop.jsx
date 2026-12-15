
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import api from "../services/api";
import ProductCard from "../components/ProductCard";

function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState(
    searchParams.get("search") || ""
  );

  const [category, setCategory] = useState(
    searchParams.get("category") || ""
  );

  const [sort, setSort] = useState(
    searchParams.get("sort") || "newest"
  );

  const [page, setPage] = useState(
    Number(searchParams.get("page")) || 1
  );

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

        if (search.trim()) {
          params.search = search.trim();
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
          ...(search.trim()
            ? { search: search.trim() }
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
  }, [search, category, sort, page, setSearchParams]);

  // Search
  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  // Category Filter
  const handleCategory = (value) => {
    setCategory(value);
    setPage(1);
  };

  // Sorting
  const handleSort = (value) => {
    setSort(value);
    setPage(1);
  };

  // Clear Filters
  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setSort("newest");
    setPage(1);
  };

  return (
    <main className="shop-page container">

      {/* Heading */}
      <div className="shop-heading">
        <span className="eyebrow">
          OUR SEAFOOD COLLECTION
        </span>

        <h1>Shop Fresh Seafood</h1>

        <p>
          Explore our collection of quality seafood products.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="shop-toolbar">

        <input
          type="search"
          placeholder="Search fish and seafood..."
          value={search}
          onChange={(e) =>
            handleSearch(e.target.value)
          }
        />

        <select
          value={category}
          onChange={(e) =>
            handleCategory(e.target.value)
          }
        >
          <option value="">All Categories</option>

          {categories.map((item) => (
            <option
              value={item._id}
              key={item._id}
            >
              {item.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) =>
            handleSort(e.target.value)
          }
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="price_low">
            Price: Low to High
          </option>
          <option value="price_high">
            Price: High to Low
          </option>
          <option value="name_asc">Name: A to Z</option>
          <option value="name_desc">Name: Z to A</option>
        </select>

      </div>

      {/* Product Results */}
      {loading ? (
        <p className="message">
          Loading products...
        </p>
      ) : error ? (
        <p className="error-message">
          {error}
        </p>
      ) : products.length > 0 ? (
        <>

          <p className="result-count">
            Showing {products.length} products
          </p>

          {/* Product Cards */}
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="pagination">

            <button
              disabled={page <= 1}
              onClick={() =>
                setPage((current) => current - 1)
              }
            >
              ← Previous
            </button>

            <span>
              Page {pagination.page || page} of{" "}
              {pagination.pages || 1}
            </span>

            <button
              disabled={
                !pagination.pages ||
                page >= pagination.pages
              }
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Next →
            </button>

          </div>

        </>
      ) : (

        /* Empty State */
        <div className="empty-state">
          <h3>No products found</h3>

          <p>
            Try changing your search or category filter.
          </p>

          <button
            className="btn btn-primary"
            onClick={clearFilters}
          >
            Clear Filters
          </button>
        </div>

      )}

    </main>
  );
}

export default Shop;
