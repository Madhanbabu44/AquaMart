import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Account() {
  const { user } = useAuth();

  return (
    <main className="container account-page">
      <span className="eyebrow">MY AQUAMART ACCOUNT</span>

      <h1>Welcome, {user?.name}</h1>

      <div className="account-card">
        <h2>Profile Information</h2>

        <div className="account-row">
          <span>Name</span>
          <strong>{user?.name}</strong>
        </div>

        <div className="account-row">
          <span>Email</span>
          <strong>{user?.email}</strong>
        </div>

        <div className="account-row">
          <span>Role</span>
          <strong>{user?.role}</strong>
        </div>

        <Link to="/shop" className="btn btn-primary">
          Continue Shopping
        </Link>
      </div>
    </main>
  );
}

export default Account;