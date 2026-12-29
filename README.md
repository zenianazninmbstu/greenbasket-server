# 🥬 GreenBasket Server — Backend API

**Powering Smart Grocery Shopping | Secure, Scalable & Intelligent**

GreenBasket Server is the backend API for the GreenBasket Smart Grocery Marketplace and Delivery System. It provides secure authentication, product and inventory management, store operations, order processing, payment integration, dashboard analytics, image uploads, and AI-powered grocery assistance.

The backend supports three user roles: Customers, Store Managers, and Administrators, providing secure and role-based access to marketplace operations.

---

## 🌐 Project Links

| Resource | URL |
|---|---|
| Live Website | https://greenbasket-client-omega.vercel.app |
| Production API | https://greenbasket-server-henna.vercel.app |
| API Base URL | https://greenbasket-server-henna.vercel.app/api |
| Client Repository | https://github.com/zenianazninmbstu/greenbasket-client |
| Server Repository | https://github.com/zenianazninmbstu/greenbasket-server |

---

## ✨ Key Features

### 🔐 Authentication & Authorization

- Secure user registration and login.
- JWT-based authentication.
- Role-based authorization.
- Customer, Store Manager, and Admin roles.
- Protected API routes.
- Password hashing using bcryptjs.
- Account access and authorization management.

### 🛒 Product Management

- Create, read, update, and delete products.
- Product category management.
- Product pricing and discount management.
- Inventory and stock management.
- Store-specific product management.
- Product image uploads using Cloudinary.
- Product availability management.

### 📦 Order Management

- Customer order creation.
- Customer order history.
- Store-specific order management.
- Order cancellation.
- Order status updates.
- Payment status tracking.
- Delivery information management.

### 💳 Payment Integration

- Stripe Checkout integration.
- Cash on Delivery support.
- Stripe webhook integration.
- Payment status management.
- Transaction tracking.
- Server-side payment processing.

### 📊 Dashboard Analytics

- Admin dashboard statistics.
- Store Manager dashboard statistics.
- Customer and manager statistics.
- Product and order statistics.
- Pending and delivered order monitoring.
- Revenue and sales calculations.
- MongoDB aggregation pipelines.

### 🤖 AI Grocery Assistant

- Google Gemini API integration.
- Grocery-related questions and suggestions.
- Product-aware recommendations.
- Alternative product suggestions.
- Grocery planning assistance.
- AI-powered shopping support.

### ❤️ Additional Marketplace Features

- Wishlist management.
- Product reviews and ratings.
- Coupon management.
- Role-based marketplace operations.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend API framework |
| TypeScript | Type-safe development |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| JSON Web Token (JWT) | Authentication |
| bcryptjs | Password hashing |
| Cloudinary | Image storage |
| Multer | File uploads |
| Stripe | Online payment processing |
| Google Gemini API | AI integration |
| Google Auth Library | Google authentication |
| dotenv | Environment configuration |
| tsx | TypeScript development server |

---

## 🚀 Installation & Local Setup

### Prerequisites

- Node.js
- npm
- MongoDB database
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/zenianazninmbstu/greenbasket-server.git
```

### 2. Navigate to the Project Folder

```bash
cd greenbasket-server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the backend project root.

Configure the environment variables required by your backend source code, including:

```env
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
GOOGLE_CLIENT_ID=your_google_client_id
```

**Important:**
- Use the exact environment variable names expected by the backend source code.
- Replace placeholder values with your own development credentials.
- Never commit the real `.env` file or expose private credentials on GitHub.
- Configure production environment variables separately in Vercel.

### 5. Run the Development Server

```bash
npm run dev
```

The local backend API will be available at:

http://localhost:5000

### 6. Build the Project

```bash
npm run build
```

### 7. Start the Production Server

```bash
npm start
```

---

## 🔌 API Routes

| API Endpoint | Description |
|---|---|
| `/api/auth` | Authentication and user management |
| `/api/products` | Product management |
| `/api/orders` | Order management |
| `/api/admin` | Admin dashboard and operations |
| `/api/manager` | Store Manager operations |
| `/api/uploads` | Product image uploads |
| `/api/payments` | Payment and Stripe Checkout |
| `/api/ai` | AI Grocery Assistant |
| `/api/wishlist` | Wishlist management |
| `/api/coupons` | Coupon management |
| `/api/reviews` | Product reviews and ratings |

---

## 🔔 Stripe Webhook Integration

**Production Webhook Endpoint:**

https://greenbasket-server-henna.vercel.app/api/payments/webhook

Stripe webhook events are received and processed by the backend to support payment verification and payment status updates.

Webhook signature verification is handled using the configured Stripe webhook secret.

---

## 📁 Project Structure

```text
greenbasket-server/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   └── server.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

---

## 🔒 Security

- Environment variables protect sensitive configuration.
- JWT-based authentication secures protected routes.
- Role-based authorization restricts access to protected operations.
- Passwords are hashed using bcryptjs.
- Server-side validation helps protect API operations.
- MongoDB credentials remain on the backend.
- Stripe payment processing and webhook verification are handled server-side.
- Private API keys and credentials are never exposed through frontend code.
- Secret environment files must never be committed to GitHub.

---

## 🚀 Deployment

The GreenBasket backend is deployed on Vercel.

- **Backend Hosting:** Vercel
- **Database:** MongoDB Atlas
- **Image Storage:** Cloudinary
- **Payment Processing:** Stripe
- **AI Integration:** Google Gemini API

**Production API:**

https://greenbasket-server-henna.vercel.app

---

## 🔗 Related Repository

**Frontend Repository:**

https://github.com/zenianazninmbstu/greenbasket-client

---

## 👩‍💻 Developer

**GitHub:** [zenianazninmbstu](https://github.com/zenianazninmbstu)

---

**GreenBasket Server — Powering Smart Grocery Shopping! 🥬**