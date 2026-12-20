# DoAble

**Your tasks, organized and ready to get done.**

**DoAble (Ver. 1)** is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) note-taking and task management web application. It lets users create, tag, pin, search, preview, and complete notes in a clean interface, backed by JWT authentication and **email OTP verification** for registration and sensitive account actions.

---

## Key Features

### Note & Task Management
- **Create, Edit & Delete Notes**: Modal editor with character-limited titles (50 chars), rich content area, and required `#tag` organization.
- **Pin Priority Notes**: Pinned notes automatically float to the top of your dashboard.
- **Mark as Complete**: Toggle completion status with distinct visual styling (strikethrough + highlighted card) while protecting completed notes from accidental edits.
- **Full Note Preview**: Click any card to view its full content, tags, and created/last-modified timestamps.
- **Instant Search**: Case-insensitive search across note titles and content.

### Authentication & Account Security
- **Email OTP Signup Verification**: New accounts must verify a 6-digit email OTP before logging in.
- **JWT Session Protection**: Authenticated requests use Bearer JWTs (`90m` session validity) managed automatically via Axios interceptors.
- **Multi-Step Sensitive Operations**: Password resets, account deactivation, and permanent account deletion require **current password confirmation + 6-digit email OTP verification + single-use verification token**.
- **Hardened OTP Delivery**:
  - Transactional email delivery powered by the **Brevo API**
  - **HMAC-SHA256** hashed OTPs & single-use `jti` tokens compared with `crypto.timingSafeEqual`
  - **15-minute** OTP expiration, **60-second** resend cooldown, and **5-attempt** lockout
  - Sliding-window **rate limiting** (60 requests per 15 minutes)
- **Atomic Account Deletion**: Uses **MongoDB transactions** to delete the user and all associated notes together safely.

---

## Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, React Modal, React Hot Toast, React OTP Input, Moment.js, React Icons
- **Backend**: Node.js, Express 5, MongoDB, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), Brevo Transactional Email API, `dotenv`, `cors`

---

## Project Structure

```text
DoAble Ver.1/
├── backend/
│   ├── config/          # MongoDB connection setup
│   ├── controllers/     # Auth, User, and Note route handlers
│   ├── middleware/      # JWT auth guard & OTP rate limiter
│   ├── models/          # Mongoose schemas (User, Note, PendingRegistration)
│   ├── Routes/          # Express route definitions
│   ├── utils/           # OTP generation, HMAC hashing & Brevo email sender
│   ├── .env.example     # Sample environment variables
│   └── index.js         # Express entry point
│
└── frontend/
    ├── public/          # App logo & static assets
    └── src/
        ├── assets/      # Illustrations & avatars
        ├── components/  # Reusable Cards, Inputs, Navbar, SearchBar, Profile Drawer
        ├── pages/       # Home Dashboard, Login, Signup, Verify OTP, 404
        └── utils/       # Axios instance, constants, helpers, toast utilities
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB** (MongoDB Atlas replica set recommended for transaction support)
- **Brevo Account** (API key and verified sender email for OTP delivery)

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd "DoAble Ver.1"
```

### 2. Setup Backend
```bash
cd backend
npm install
```

Create a `.env` file in `backend/` using `backend/.env.example`:
```env
MONGODB_URI=your_mongodb_connection_string
ACCESS_TOKEN_SECRET=your_access_token_secret
DELETE_TOKEN_SECRET=your_verification_token_secret
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your_verified_sender_email
BREVO_SENDER_NAME=DoAble
```

> **Note:** Ensure your MongoDB connection configuration (`backend/config.json` or `.env`) is kept private and never committed to Git.

Start the backend server:
```bash
npm start
```
The API server starts on `http://localhost:8000`.

### 3. Setup Frontend
```bash
cd ../frontend
npm install
npm run dev
```
The frontend development server starts on `http://localhost:5173`.

---

## API Endpoints Overview

| Category | Endpoints |
| :--- | :--- |
| **Auth** | `POST /create-account`, `POST /verify-signup-otp`, `POST /resend-otp`, `POST /login` |
| **Account Security** | `GET /get-user`, 3-step flows for Password Reset (`/verify-reset-password`, `/verify-reset-otp`, `/reset-password`), Deactivation (`/verify-deactivate-password`, `/verify-deactivate-otp`, `/deactivate-account`), and Deletion (`/verify-delete-password`, `/verify-delete-otp`, `/delete-user`) |
| **Notes** | `GET /get-notes`, `POST /add-note`, `PUT /edit-note/:noteId`, `DELETE /delete-note/:noteId`, `PUT /update-note-pinned/:noteId`, `PUT /complete-note/:noteId`, `GET /search-notes/` |

---

## Author

**Gautam Mehto**
