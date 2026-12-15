import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="logo footer-logo">
            Aqua<span>Mart</span>
            <small>FRESH FROM THE OCEAN</small>
          </Link>
          <p>
            Bringing fresh, quality seafood straight from the ocean
            to your doorstep.
          </p>
        </div>

        <div>
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/shop">Shop</Link>
          <a href="/#categories">Categories</a>
        </div>

        <div>
          <h3>Customer Support</h3>
          <p>Email: support@aquamart.com</p>
          <p>Phone: +91 98765 43210</p>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} AquaMart. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;