# ShopEase – E-Commerce Web Application

A full-stack e-commerce app with product management, cart, checkout, and order tracking.

## Features

- **User Auth** – Register/Login with JWT (Customer & Admin roles)
- **Product Catalog** – Browse, search, filter by category & price
- **Shopping Cart** – Add/remove items, adjust quantities (localStorage)
- **Checkout** – Place orders with shipping address
- **Order Tracking** – View your order history and status
- **Admin Panel** – Full product CRUD + manage all orders/statuses

## Tech Stack

- **Backend**: Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs
- **Frontend**: Vanilla HTML/CSS/JS – no framework, fully responsive

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: add your MONGODB_URI and JWT_SECRET
npm run dev
```

### Frontend

Open `frontend/index.html` with Live Server (VS Code) on port 5500,  
or any static server. The backend runs on port 5000.

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/register | – | Register user |
| POST | /api/auth/login | – | Login |
| GET | /api/auth/me | User | Current user |
| GET | /api/products | – | List products |
| POST | /api/products | Admin | Create product |
| PUT | /api/products/:id | Admin | Update product |
| DELETE | /api/products/:id | Admin | Delete product |
| GET | /api/orders | User/Admin | List orders |
| POST | /api/orders | User | Place order |
| PATCH | /api/orders/:id/status | Admin | Update status |

## Roles

- **Customer** – browse, add to cart, checkout, view own orders
- **Admin** – all above + add/edit/delete products, manage all orders

## Project Structure

```
ecommerce/
├── backend/
│   ├── config/db.js
│   ├── middleware/auth.js
│   ├── models/User.js, Product.js, Order.js
│   ├── routes/auth.js, products.js, orders.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── index.html          ← Main store (shop/orders/admin)
    ├── pages/auth.html     ← Login/Register
    ├── css/store.css
    ├── css/auth.css
    └── js/api.js, store.js
```
