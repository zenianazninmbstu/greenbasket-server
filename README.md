# 🥬 GreenBasket Server – Backend API

GreenBasket Server is the backend API for the GreenBasket Smart Grocery Marketplace and Delivery System. It provides secure authentication, product management, store management, order processing, payment integration, dashboard analytics, image uploads, and AI-powered grocery assistance.

## 🌐 Project Links

- **Live Website:** https://greenbasket-client-omega.vercel.app
- **Production API:** https://greenbasket-server-henna.vercel.app
- **Client Repository:** https://github.com/zenianazninmbstu/greenbasket-client

## ✨ Key Features

### 🔐 Authentication & Authorization
- Custom JWT authentication.
- Secure user registration and login.
- Role-based authorization.
- Customer, Store Manager, and Admin roles.
- Protected API routes.
- Password hashing using bcryptjs.

### 🛒 Product Management
- Create, read, update, and delete products.
- Product category management.
- Product price and discount management.
- Inventory and stock management.
- Store-specific product management.
- Product image upload using Cloudinary.

### 📦 Order Management
- Customer order creation.
- Store-specific order management.
- Order history.
- Order cancellation.
- Order status updates.
- Payment status tracking.

### 💳 Payment Integration
- Stripe checkout integration.
- Cash on Delivery support.
- Stripe webhook integration.
- Payment status management.
- Transaction tracking.
- Secure server-side payment processing.

### 📊 Dashboard Analytics
- Admin dashboard statistics.
- Store Manager dashboard statistics.
- Total customers and managers.
- Total products and orders.
- Pending and delivered orders.
- Revenue and sales calculations.
- MongoDB aggregation pipelines.

### 🤖 AI Grocery Assistant
- Google Gemini API integration.
- Grocery-related questions.
- Product recommendations.
- Alternative product suggestions.
- Weekly grocery list recommendations.
- AI-powered shopping assistance.

## 🛠️ Technologies Used

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Stripe
- Google Gemini API
- Cloudinary
- Multer
- tsx

## 🚀 Installation and Setup

### 1. Clone the repository


git clone https://github.com/zenianazninmbstu/greenbasket-server.git


### 2. Navigate to the project folder


cd greenbasket-server


### 3. Install dependencies


npm install


### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Add your own development credentials:


PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:3000

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

GEMINI_API_KEY=your_gemini_api_key


**Important:** Use the exact environment variable names configured in your backend source code. Never commit real credentials or secret keys to GitHub.

### 5. Run the development server


npm run dev


The backend API will run at:

http://localhost:5000

### 6. Build the project


npm run build


### 7. Start the production server


npm run start


## 🔌 API Routes

| API Endpoint | Description |
|---|---|
| `/api/auth` | Authentication and user management |
| `/api/products` | Product management |
| `/api/orders` | Order management |
| `/api/admin` | Admin dashboard and operations |
| `/api/manager` | Store Manager operations |
| `/api/uploads` | Product image uploads |
| `/api/payments` | Payment and Stripe checkout |
| `/api/ai` | AI Grocery Assistant |

## 🔔 Stripe Webhook

Production webhook endpoint:


https://greenbasket-server-henna.vercel.app/api/payments/webhook


Stripe webhook events are handled securely on the backend.

## 📁 Project Structure


greenbasket-server/
├── scripts/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.ts
├── package.json
├── tsconfig.json
└── README.md


## 🔒 Security

- Environment variables for sensitive configuration.
- JWT-based authentication.
- Role-based route protection.
- Password hashing.
- Secure payment processing.
- Server-side API validation.
- Protected database operations.
- Secret credentials are never exposed to the frontend.

## 🔗 Related Repository

**Frontend Repository:**  
https://github.com/zenianazninmbstu/greenbasket-client

---

**GreenBasket Server – Powering Smart Grocery Shopping! 🥬**