# AquaMart – Fish & Seafood E-Commerce Platform

AquaMart is a full-stack fish and seafood e-commerce platform built using the MERN stack. Customers can browse seafood products, manage their cart and wishlist, place orders, make online payments, and track their purchases. Administrators can manage products, categories, inventory, orders, reports, notifications, and activity logs.

## Features

### Customer Features
- Customer registration, login and logout
- Secure authentication using JWT and HttpOnly cookies
- Browse seafood products and categories
- Product search, filtering, sorting and pagination
- Product details and stock availability
- Shopping cart management
- Wishlist management
- Saved delivery addresses
- Secure checkout
- Razorpay online payment integration
- Order history and order details
- Order cancellation (when eligible)
- Customer profile management
- Notifications
- Responsive user interface

### Admin Features
- Admin dashboard with business statistics
- Product management (Create, Read, Update, Delete)
- Category management
- Inventory and stock management
- Order management and status updates
- Sales reports and analytics
- Activity logs and audit trail
- Notification management

### Security Features
- Password hashing using bcrypt
- JWT-based authentication
- HttpOnly authentication cookies
- Role-based authorization
- Protected API routes
- Server-side input validation
- Backend-calculated order totals
- Razorpay payment signature verification
- Centralized error handling

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- React Router DOM
- Axios
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcryptjs
- Razorpay SDK
- Validator

### Development Tools
- Visual Studio Code
- Postman
- MongoDB
- Git and GitHub
- Razorpay Test Mode

## Project Structure

```text
Aqua Mart/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── .env
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── server.js
│   ├── seedAdmin.js
│   ├── package.json
│   ├── .env
│   └── .env.example
│
├── API_DOCUMENTATION.md
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following:
- Node.js and npm
- MongoDB local server or MongoDB Atlas
- Postman
- Git (optional)

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd "Aqua Mart"
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

```env
PORT=5000
NODE_ENV=development

MONGO_URI=mongodb://127.0.0.1:27017/aquamart

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

ADMIN_NAME=AquaMart Admin
ADMIN_EMAIL=admin@aquamart.com
ADMIN_PASSWORD=ChangeThisAdminPassword

RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Replace the placeholder values with your actual development credentials.
Configure the Cloudinary values in the backend environment (including Render)
to enable admin product image uploads. Product documents store the resulting
Cloudinary secure URL in the `image` field.

### 3. Create Admin Account

Make sure MongoDB is running.

```bash
npm run seed:admin
```

The seed script creates the initial admin account using the environment variables.

### 4. Start Backend

```bash
npm run dev
```

Backend runs at:

http://localhost:5000

Health check:

http://localhost:5000/api/health

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env` inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start frontend:

```bash
npm run dev
```

Frontend runs at:

http://localhost:5173

## API Documentation

Detailed API endpoint documentation is available in:

`API_DOCUMENTATION.md`

Base API URL:

```text
http://localhost:5000/api
```

## Authentication

AquaMart uses JWT authentication with an HttpOnly cookie.

- Customers can register and log in.
- Administrators use the seeded admin account.
- Protected endpoints require authentication.
- Admin endpoints require the admin role.
- The frontend Axios instance uses `withCredentials: true`.

## Payment Integration

AquaMart integrates Razorpay for online payments.

For development:
1. Create a Razorpay account.
2. Enable Test Mode.
3. Generate Test API keys.
4. Add the keys to backend `.env`.
5. Test the checkout flow using Razorpay test credentials and payment methods.

Never expose the Razorpay secret key in frontend code or commit it to GitHub.

## Testing

Use Postman to test the backend APIs.

Recommended test sequence:

1. Check backend health.
2. Register a customer.
3. Login as customer.
4. Fetch product categories.
5. Fetch products.
6. Add products to cart.
7. Manage wishlist.
8. Save delivery addresses.
9. Create an order.
10. Create Razorpay payment order.
11. Verify payment.
12. Check customer order history.
13. Login as admin.
14. Test product and category management.
15. Test order management.
16. Test dashboard and reports.
17. Test notifications and activity logs.

Refer to `API_DOCUMENTATION.md` for endpoint details.

## Environment Variables and Security

- Never commit `.env` files.
- Use strong JWT secrets.
- Use Razorpay test keys only for development.
- Use HTTPS in production.
- Configure secure cookies in production.
- Apply rate limiting and CSRF protection before production deployment.
- Keep MongoDB credentials private.
- Validate all incoming data on the backend.

## Database Models

The application uses MongoDB collections represented by Mongoose models:

- User
- Category
- Product
- Cart
- Order
- Payment
- Wishlist
- Notification
- ActivityLog

## Future Improvements

- Automated payment webhooks and reconciliation
- MongoDB transactions for order and stock operations
- Email and SMS notifications
- Product reviews and ratings
- Advanced sales analytics
- Automated inventory alerts
- Deployment and CI/CD pipeline

## Author

Developed as a MERN Stack Full Stack Developer project.

**Project Name:** AquaMart  
**Project Type:** Fish & Seafood E-Commerce Platform  
**Architecture:** MERN Stack
