
import { Link } from "react-router-dom";
import { useWishlist } from "../context/WishlistContext";

function Wishlist() {
  const {
    wishlist,
    loading,
    removeFromWishlist,
    clearWishlist,
  } = useWishlist();

  const handleRemove = async (productId) => {
    try {
      await removeFromWishlist(productId);
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to remove product."
      );
    }
  };

  const handleClear = async () => {
    if (!window.confirm("Clear your entire wishlist?")) {
      return;
    }

    try {
      await clearWishlist();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to clear wishlist."
      );
    }
  };

  if (loading) {
    return (
      <main className="container wishlist-page">
        <p className="message">Loading wishlist...</p>
      </main>
    );
  }

  return (
    <main className="container wishlist-page">
      <div className="wishlist-heading">
        <span className="eyebrow">YOUR FAVOURITES</span>
        <h1>My Wishlist</h1>
        <p>
          Your favourite seafood products, all in one place.
        </p>
      </div>

      {wishlist.length > 0 ? (
        <>
          <div className="wishlist-toolbar">
            <p>
              {wishlist.length} saved product(s)
            </p>

            <button
              type="button"
              className="wishlist-clear-btn"
              onClick={handleClear}
            >
              Clear Wishlist
            </button>
          </div>

          <div className="product-grid">
            {wishlist.map((product) => (
              <div
                className="wishlist-card"
                key={product._id}
              >
                <Link to={`/products/${product._id}`}>
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://placehold.co/400x300?text=Fresh+Seafood";
                    }}
                  />
                </Link>

                <div className="wishlist-card-content">
                  <span className="product-category">
                    {product.category?.name || "Seafood"}
                  </span>

                  <h3>{product.name}</h3>

                  <h4>
                    ₹{Number(product.price).toFixed(2)}
                    <small> / {product.unit}</small>
                  </h4>

                  {Number(product.stock) <= 0 ? (
                    <p className="stock-out">
                      Out of Stock
                    </p>
                  ) : (
                    <p className="stock-available">
                      In Stock
                    </p>
                  )}

                  <div className="wishlist-actions">
                    <Link
                      to={`/products/${product._id}`}
                      className="wishlist-view-btn"
                    >
                      View Product
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        handleRemove(product._id)
                      }
                      className="wishlist-remove-btn"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <h2>Your Wishlist is Empty ♡</h2>

          <p>
            Save your favourite seafood products here.
          </p>

          <Link
            to="/shop"
            className="btn btn-primary"
          >
            Explore Products
          </Link>
        </div>
      )}
    </main>
  );
}

export default Wishlist;
