
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import NotificationBell from "./NotificationBell";
function Navbar() {
  const { user, logout, loading } = useAuth();
  const { cartCount } = useCart();
  const { wishlist } = useWishlist();

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="navbar">
      <div className="container nav-content">

        {/* Logo */}
        <Link to="/" className="logo">
          Aqua<span>Mart</span>
          <small>FRESH FROM THE OCEAN</small>
        </Link>

        {/* Main Navigation */}
        <nav className="nav-links">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/shop">Shop</NavLink>

          <a href="/#categories">Categories</a>
          <a href="/#about">About</a>

          {/* Admin Navigation */}
          {!loading && user?.role === "admin" && (
            <>
              <NavLink to="/admin">
                Admin Dashboard
              </NavLink>
              <NavLink to="/admin/reports">
                Reports & Analytics
                </NavLink>
              <NavLink to="/admin/categories">
                Manage Categories
              </NavLink>

              <NavLink to="/admin/products">
                Manage Products
              </NavLink>

              <NavLink to="/admin/inventory">
                Inventory
              </NavLink>

              <NavLink to="/admin/orders">
                Manage Orders
              </NavLink>
              <NavLink to="/admin/activity-logs">
  Activity Logs
</NavLink>
            </>
          )}

          {/* Customer Profile */}
          {!loading && user?.role === "customer" && (
            <>
              <NavLink to="/my-orders">
                My Orders
              </NavLink>

              <NavLink to="/profile">
                My Profile
              </NavLink>
            </>
          )}
        </nav>

        {/* Right Navigation Actions */}
        <div className="nav-actions">

          {/* Cart */}
          <Link to="/cart" className="cart-link">
            🛒 Cart ({cartCount})
          </Link>
{user && <NotificationBell />}
          {/* Wishlist */}
          {!loading && user?.role === "customer" && (
            <Link
              to="/wishlist"
              className="navbar-wishlist-link"
            >
              ♡ Wishlist ({wishlist.length})
            </Link>
          )}
<NavLink to="/addresses">
  My Addresses
</NavLink>
          {/* Authentication */}
          {loading ? (
            <span>Loading...</span>
          ) : user ? (
            <>
              <Link to="/account" className="account-link">
                Hi, {user.name?.split(" ")[0]}
              </Link>

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="login-link">
                Login
              </Link>

              <Link to="/register" className="register-link">
                Register
              </Link>
            </>
          )}

        </div>
      </div>
    </header>
  );
}

export default Navbar;
