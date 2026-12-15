import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import ProductCard from "../components/ProductCard";

function Home() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [categoryResponse, productResponse] = await Promise.all([
          api.get("/categories"),
          api.get("/products?limit=8&sort=newest"),
        ]);

        setCategories(categoryResponse.data.data || []);
        setProducts(productResponse.data.data.products || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load products. Please check the backend."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-content">
          <div className="hero-text">
            <span className="eyebrow">FRESHNESS YOU CAN TRUST</span>

            <h1>
              Fresh Seafood.
              <br />
              <span>Delivered Fresh.</span>
            </h1>

            <p>
              Discover premium quality fish and seafood, carefully
              selected and delivered fresh to your doorstep.
            </p>

            <div className="hero-buttons">
              <Link to="/shop" className="btn btn-primary">
                Explore Products →
              </Link>

              <a href="#categories" className="btn btn-outline">
                View Categories
              </a>
            </div>

            <div className="hero-features">
              <span>✓ Fresh Quality</span>
              <span>✓ Easy Ordering</span>
              <span>✓ Secure Shopping</span>
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=1000"
              alt="Fresh seafood"
            />
            <div className="hero-image-label">
              <span>100% Fresh</span>
              <small>Quality seafood selection</small>
            </div>
          </div>
        </div>
      </section>

      <section className="section container" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE OUR COLLECTION</span>
            <h2>Shop by Categories</h2>
            <p>Find your favourite seafood collection.</p>
          </div>

          <Link to="/shop" className="text-link">
            View All →
          </Link>
        </div>

        <div className="category-grid">
          {categories.length > 0 ? (
            categories.map((category) => (
              <Link
                to={`/shop?category=${category._id}`}
                className="category-card"
                key={category._id}
              >
                <img
                  src={
                    category.image ||
                    "https://placehold.co/500x400?text=Seafood"
                  }
                  alt={category.name}
                />
                <div className="category-overlay">
                  <h3>{category.name}</h3>
                  <span>Explore Collection →</span>
                </div>
              </Link>
            ))
          ) : (
            <p>No categories available yet.</p>
          )}
        </div>
      </section>

      <section className="section featured-section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HANDPICKED FOR YOU</span>
              <h2>Featured Products</h2>
              <p>Discover our latest seafood products.</p>
            </div>

            <Link to="/shop" className="text-link">
              Shop All →
            </Link>
          </div>

          {loading ? (
            <p className="message">Loading products...</p>
          ) : error ? (
            <p className="error-message">{error}</p>
          ) : products.length > 0 ? (
            <div className="product-grid">
              {products.slice(0, 8).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <p className="message">No products available yet.</p>
          )}
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="container about-content">
          <div>
            <span className="eyebrow">WHY AQUAMART?</span>
            <h2>Freshness is our promise.</h2>
            <p>
              We make seafood shopping simple. Explore our collection,
              choose your favourites and enjoy a convenient online
              shopping experience.
            </p>
            <Link to="/shop" className="btn btn-primary">
              Start Shopping →
            </Link>
          </div>

          <div className="about-features">
            <div><span>01</span><h3>Quality Selection</h3></div>
            <div><span>02</span><h3>Convenient Shopping</h3></div>
            <div><span>03</span><h3>Customer Focused</h3></div>
          </div>
        </div>
      </section>
    </>
  );
}

export default Home;