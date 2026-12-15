import { Link, useLocation } from "react-router-dom";

function OrderSuccess() {
  const location = useLocation();

  const order = location.state?.order;

  return (
    <main className="container order-success-page">
      <div className="success-card">
        <div className="success-icon">✓</div>

        <span className="eyebrow">ORDER CONFIRMATION</span>

        <h1>Your Order Has Been Placed!</h1>

        <p>
          Thank you for shopping with AquaMart.
          Your order has been successfully created.
        </p>

        {order && (
          <div className="order-reference">
            <span>Order Reference</span>
            <strong>{order.orderReference}</strong>

            <span>Order Amount</span>
            <strong>
              ₹{Number(order.totalAmount).toFixed(2)}
            </strong>

            <span>Payment Status</span>
            <strong>{order.paymentStatus}</strong>
          </div>
        )}

        <Link to="/shop" className="btn btn-primary">
          Continue Shopping →
        </Link>
      </div>
    </main>
  );
}

export default OrderSuccess;