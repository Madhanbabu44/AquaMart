# AquaMart API Documentation

## 1. Overview

AquaMart provides REST APIs for customer authentication, products, categories, cart, orders, payments, wishlist, addresses, dashboard, reports, notifications and activity logs.

**Base URL**

```text
http://localhost:5000/api
```

**Content-Type**

```text
application/json
```

## 2. Authentication

Authentication uses JWT stored in an HttpOnly cookie.

For Postman, preserve cookies between requests after login.

For protected requests, the backend also supports:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authorization Levels

| Role | Access |
|---|---|
| Public | Public product and category endpoints |
| Customer | Customer account, cart, wishlist, addresses and orders |
| Admin | Admin dashboard, products, categories, orders, reports and activity logs |

### Common Response Format

Success:

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Something went wrong"
}
```

The exact response data varies by endpoint.

---

# 3. Authentication APIs

Base path: `/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer |
| POST | `/auth/login` | Public | Login |
| POST | `/auth/logout` | Authenticated | Logout |
| GET | `/auth/me` | Authenticated | Get current user |
| PATCH | `/auth/me` | Authenticated | Update profile |

### Register

```http
POST /api/auth/register
```

Request:

```json
{
  "name": "Test Customer",
  "email": "customer@example.com",
  "password": "Customer@123"
}
```

### Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "admin@aquamart.com",
  "password": "YOUR_ADMIN_PASSWORD"
}
```

### Get Current User

```http
GET /api/auth/me
```

### Update Profile

```http
PATCH /api/auth/me
```

Request:

```json
{
  "name": "Updated Customer",
  "phone": "9876543210"
}
```

---

# 4. Category APIs

Base path: `/categories`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | Get active categories |
| GET | `/categories?all=true` | Admin | Get all categories |
| GET | `/categories/:id` | Public | Get category details |
| POST | `/categories` | Admin | Create category |
| PUT | `/categories/:id` | Admin | Update category |
| DELETE | `/categories/:id` | Admin | Delete category |

### Create Category

```http
POST /api/categories
```

Request:

```json
{
  "name": "Sea Fish",
  "description": "Fresh sea fish products",
  "image": "https://example.com/sea-fish.jpg"
}
```

### Update Category

```http
PUT /api/categories/CATEGORY_ID
```

Request:

```json
{
  "name": "Fresh Sea Fish",
  "description": "Fresh seafood products",
  "isActive": true
}
```

---

# 5. Product APIs

Base path: `/products`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/products` | Public | List products |
| GET | `/products/:id` | Public | Product details |
| GET | `/products/admin/all` | Admin | All products including inactive |
| POST | `/products/upload-image` | Admin | Upload a product image |
| POST | `/products` | Admin | Create product |
| PUT | `/products/:id` | Admin | Update product |
| DELETE | `/products/:id` | Admin | Delete or deactivate product |

### Create Product

```http
POST /api/products
```

Request:

```json
{
  "name": "Fresh Vanjaram Fish",
  "description": "Freshly sourced Vanjaram fish",
  "category": "CATEGORY_ID",
  "image": "https://example.com/vanjaram.jpg",
  "price": 850,
  "unit": "kg",
  "stock": 25,
  "status": "active"
}
```

### Upload Product Image

```http
POST /api/products/upload-image
Content-Type: multipart/form-data
```

Send a file in the `image` field. JPG, PNG, and WebP files up to 5 MB are
accepted. The endpoint requires an authenticated admin and returns the
Cloudinary secure URL:

```json
{
  "success": true,
  "message": "Product image uploaded successfully",
  "data": {
    "image": "https://res.cloudinary.com/..."
  }
}
```

Use the returned `data.image` value in the product's `image` field when
creating or updating the product.

### Product Search and Filters

```http
GET /api/products?search=vanjaram
```

Category:

```http
GET /api/products?category=CATEGORY_ID
```

Price:

```http
GET /api/products?minPrice=100&maxPrice=1000
```

Sorting:

```http
GET /api/products?sort=price_low
```

Supported sorting values:

- newest
- oldest
- price_low
- price_high
- name_asc
- name_desc

Pagination:

```http
GET /api/products?page=1&limit=10
```

---

# 6. Cart APIs

Base path: `/cart`

All endpoints require customer authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/cart` | Get customer cart |
| POST | `/cart/items` | Add product |
| PATCH | `/cart/items/:productId` | Update quantity |
| DELETE | `/cart/items/:productId` | Remove product |
| DELETE | `/cart` | Clear cart |

### Add to Cart

```http
POST /api/cart/items
```

Request:

```json
{
  "productId": "PRODUCT_ID",
  "quantity": 2
}
```

### Update Cart Item

```http
PATCH /api/cart/items/PRODUCT_ID
```

Request:

```json
{
  "quantity": 3
}
```

---

# 7. Address APIs

Base path: `/addresses`

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/addresses` | Get saved addresses |
| POST | `/addresses` | Add address |
| PUT | `/addresses/:addressId` | Update address |
| DELETE | `/addresses/:addressId` | Delete address |
| PATCH | `/addresses/:addressId/default` | Set default address |

### Add Address

```http
POST /api/addresses
```

Request:

```json
{
  "fullName": "Test Customer",
  "phone": "9876543210",
  "addressLine": "No 10, Main Road",
  "landmark": "Near Bus Stand",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "pincode": "600040",
  "isDefault": true
}
```

---

# 8. Wishlist APIs

Base path: `/wishlist`

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/wishlist` | Get wishlist |
| POST | `/wishlist/items` | Add product |
| DELETE | `/wishlist/items/:productId` | Remove product |
| DELETE | `/wishlist` | Clear wishlist |

### Add Wishlist Product

```http
POST /api/wishlist/items
```

Request:

```json
{
  "productId": "PRODUCT_ID"
}
```

---

# 9. Order APIs

Base path: `/orders`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/orders/checkout` | Customer | Create order |
| GET | `/orders/my-orders` | Customer | Customer order history |
| GET | `/orders/my-orders/:id` | Customer | Get own order details |
| PATCH | `/orders/my-orders/:id/cancel` | Customer | Cancel eligible order |
| GET | `/orders/admin/all` | Admin | Get all orders |
| PATCH | `/orders/admin/:id/status` | Admin | Update order status |

### Checkout

```http
POST /api/orders/checkout
```

Request:

```json
{
  "deliveryAddress": {
    "fullName": "Test Customer",
    "phone": "9876543210",
    "addressLine": "No 10, Main Road",
    "city": "Chennai",
    "state": "Tamil Nadu",
    "pincode": "600040"
  }
}
```

The backend calculates product prices and order totals using database values.

### Get My Orders

```http
GET /api/orders/my-orders?page=1&limit=10
```

### Cancel Order

```http
PATCH /api/orders/my-orders/ORDER_ID/cancel
```

### Get All Orders (Admin)

```http
GET /api/orders/admin/all?page=1&limit=10
```

### Update Order Status (Admin)

```http
PATCH /api/orders/admin/ORDER_ID/status
```

Request:

```json
{
  "orderStatus": "Confirmed"
}
```

Supported order statuses:

- Pending
- Confirmed
- Processing
- Shipped
- Delivered
- Cancelled

Processing requires successful payment in the current order workflow.

---

# 10. Payment APIs

Base path: `/payments`

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/payments/create-order` | Create Razorpay payment order |
| POST | `/payments/verify` | Verify Razorpay payment |

### Create Razorpay Order

```http
POST /api/payments/create-order
```

Request:

```json
{
  "orderId": "MONGODB_ORDER_ID"
}
```

### Verify Payment

```http
POST /api/payments/verify
```

Request:

```json
{
  "razorpay_order_id": "RAZORPAY_ORDER_ID",
  "razorpay_payment_id": "RAZORPAY_PAYMENT_ID",
  "razorpay_signature": "RAZORPAY_SIGNATURE"
}
```

The backend verifies the payment signature and checks the payment details with Razorpay before marking the order as paid.

Do not manually generate or fake successful payment verification data.

---

# 11. Dashboard APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/dashboard/admin` | Admin | Admin dashboard statistics |

### Get Admin Dashboard

```http
GET /api/dashboard/admin
```

Dashboard data includes:

- Total products
- Active products
- Total categories
- Total orders
- Pending orders
- Low-stock products
- Total revenue from paid orders
- Recent orders

---

# 12. Reports APIs

Base path: `/reports`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/reports/sales` | Admin | Sales analytics |

### Get Sales Report

```http
GET /api/reports/sales
```

Date filter:

```http
GET /api/reports/sales?startDate=2026-12-01&endDate=2026-12-16
```

Report data includes:

- Total orders
- Paid orders
- Pending payments
- Failed payments
- Total revenue
- Sales trend
- Top-selling products

Revenue is calculated from paid orders.

---

# 13. Notification APIs

Base path: `/notifications`

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | Get user notifications |
| PATCH | `/notifications/read-all` | Mark all as read |
| PATCH | `/notifications/:id/read` | Mark one as read |
| DELETE | `/notifications/:id` | Delete notification |

### Get Notifications

```http
GET /api/notifications?page=1&limit=20
```

### Mark One as Read

```http
PATCH /api/notifications/NOTIFICATION_ID/read
```

### Mark All as Read

```http
PATCH /api/notifications/read-all
```

---

# 14. Activity Log APIs

Base path: `/activity-logs`

Admin access required.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/activity-logs` | Get activity logs |
| GET | `/activity-logs/:id` | Get activity details |

### Get Activity Logs

```http
GET /api/activity-logs?page=1&limit=10
```

Filter by module:

```http
GET /api/activity-logs?module=product
```

Filter by date:

```http
GET /api/activity-logs?startDate=2026-12-01&endDate=2026-12-16
```

Supported modules:

- product
- category
- order
- inventory
- user
- system

### Get Activity Details

```http
GET /api/activity-logs/ACTIVITY_LOG_ID
```

Activity information includes:

- User details
- Action
- Description
- Module
- Target ID
- Target name
- IP address
- Created date

---

# 15. Health Check

```http
GET /api/health
```

Used to verify that the backend server is running.

---

# 16. Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request or validation error |
| 401 | Authentication required |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Conflict or duplicate resource |
| 500 | Internal server error |

---

# 17. Postman Testing Checklist

## Authentication
- [ ] Register customer
- [ ] Login customer
- [ ] Get current user
- [ ] Update profile
- [ ] Logout
- [ ] Verify protected endpoint without login returns 401

## Products and Categories
- [ ] Create category as admin
- [ ] Get categories
- [ ] Update category
- [ ] Create product as admin
- [ ] Search products
- [ ] Filter products
- [ ] Sort products
- [ ] Test pagination
- [ ] Update product
- [ ] Delete or deactivate product

## Cart and Wishlist
- [ ] Add product to cart
- [ ] Update quantity
- [ ] Remove product
- [ ] Clear cart
- [ ] Add wishlist product
- [ ] Remove wishlist product

## Addresses and Orders
- [ ] Add address
- [ ] Update address
- [ ] Set default address
- [ ] Delete address
- [ ] Checkout
- [ ] Get customer orders
- [ ] Cancel eligible order
- [ ] Update order status as admin

## Payments
- [ ] Create Razorpay order
- [ ] Complete test payment
- [ ] Verify payment
- [ ] Confirm order payment status

## Admin
- [ ] Dashboard
- [ ] Sales report
- [ ] Notifications
- [ ] Activity logs
- [ ] Activity details

---

# 18. Important Notes

1. All protected APIs require a valid login.
2. Admin APIs require the admin role.
3. The backend calculates order totals; frontend totals are not trusted.
4. Passwords are stored as hashes.
5. Razorpay secret credentials must remain on the backend.
6. Product stock must be checked during cart and checkout operations.
7. Never commit `.env` files to GitHub.
8. Inventory-specific endpoints should be documented using their exact registered routes in the backend.
9. Payment webhooks, transaction-based stock handling, CSRF protection and production rate limiting should be completed before a public production launch.
