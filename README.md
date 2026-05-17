# PawConnect — Full-Stack Pet Adoption & Social Networking Platform

A complete full-stack web application built with HTML5, CSS3, Vanilla JavaScript, Node.js, Express, MongoDB, and Socket.io.

---

## Project Structure

```
pawconnect/
│
├── frontend/                    ← Phase 1 (COMPLETE)
│   ├── index.html               Landing page (all pages in one SPA)
│   ├── css/style.css            Shared stylesheet
│   └── js/pages.js              App logic + API integration
│
└── pawconnect-backend/          ← Phase 2 (COMPLETE)
    ├── server.js                Entry point (Express + Socket.io)
    ├── .env                     Environment variables
    ├── .env.example             Template
    ├── config/
    │   └── db.js                MongoDB connection
    ├── models/
    │   ├── User.js
    │   ├── Pet.js
    │   ├── AdoptionRequest.js
    │   ├── Post.js
    │   ├── Message.js
    │   ├── Notification.js
    │   └── Report.js
    ├── middleware/
    │   ├── auth.js              JWT protect + role authorize
    │   ├── error.js             Central error handler
    │   ├── upload.js            Multer file upload
    │   └── asyncHandler.js      Async error wrapper
    ├── controllers/
    │   ├── authController.js
    │   ├── petController.js
    │   ├── adoptionController.js
    │   ├── postController.js
    │   ├── messageController.js
    │   ├── userController.js
    │   └── adminController.js
    ├── routes/
    │   ├── auth.js
    │   ├── pets.js
    │   ├── adoptions.js
    │   ├── posts.js
    │   ├── messages.js
    │   ├── users.js
    │   └── admin.js
    └── scripts/
        └── seed.js              Sample data seeder
```

---

## Quick Start

### Step 1: Install MongoDB

Download and install MongoDB Community Server from https://www.mongodb.com/try/download/community

Start MongoDB:
```bash
mongod
# Verify it's running:
mongosh
```

### Step 2: Set Up the Backend

```bash
cd pawconnect-backend
npm install
# .env is already configured for local development
```

### Step 3: Seed Sample Data

```bash
node scripts/seed.js --fresh
```

Test credentials printed after seeding:
- **Admin:**    admin@pawconnect.com  /  Admin@1234
- **Shelter:**  shelter1@pawconnect.com  /  Shelter@1234
- **Adopter:**  aryan@example.com  /  Adopter@1234

### Step 4: Start the Backend

```bash
npm run dev      # development (auto-restart)
# or
npm start        # production
```

You should see:
```
PawConnect server running in development mode on port 5000
MongoDB connected: localhost
```

Test health check:
```bash
curl http://localhost:5000/api/health
```

### Step 5: Open the Frontend

Open `frontend/index.html` directly in your browser, or serve it:

```bash
cd frontend
npx serve .
# Open http://localhost:3000
```

> **Note:** The frontend works even without the backend running — it falls back to built-in static sample data automatically.

---

## Features

| Feature | Status |
|---------|--------|
| User registration & login (JWT) | ✅ |
| Role-based access (adopter / shelter / admin) | ✅ |
| Pet listings with search & filter | ✅ |
| Adoption application workflow | ✅ |
| Real-time chat (Socket.io) | ✅ |
| Social feed with likes & comments | ✅ |
| Follow shelters | ✅ |
| Admin dashboard & analytics | ✅ |
| User management (block/approve) | ✅ |
| Notifications | ✅ |
| Static fallback (works offline) | ✅ |

---

## API Reference

All endpoints return `{ success: true/false, data: {...} }`.

Protected routes require: `Authorization: Bearer <token>`

### Auth
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/auth/me | Private |
| PUT | /api/auth/updateprofile | Private |
| PUT | /api/auth/changepassword | Private |

### Pets
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/pets | Public |
| GET | /api/pets/:id | Public |
| GET | /api/pets/my | Private |
| POST | /api/pets | Shelter/Admin |
| PUT | /api/pets/:id | Owner/Admin |
| DELETE | /api/pets/:id | Owner/Admin |

### Adoptions
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/adoptions | Adopter |
| GET | /api/adoptions/mine | Private |
| GET | /api/adoptions/received | Shelter/Admin |
| PUT | /api/adoptions/:id/status | Shelter/Admin |
| PUT | /api/adoptions/:id/withdraw | Adopter |

### Posts
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/posts | Public |
| POST | /api/posts | Private |
| PUT | /api/posts/:id/like | Private |
| POST | /api/posts/:id/comments | Private |

### Messages
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/messages/conversations | Private |
| GET | /api/messages/:conversationId | Private |
| POST | /api/messages | Private |

### Admin
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | /api/admin/users | Admin |
| PUT | /api/admin/users/:id/block | Admin |
| PUT | /api/admin/users/:id/verify-shelter | Admin |
| GET | /api/admin/analytics | Admin |
| POST | /api/admin/announcements | Admin |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend markup | HTML5 |
| Frontend styles | CSS3 (no framework) |
| Frontend logic | Vanilla JavaScript (ES2020+) |
| Runtime | Node.js 18+ |
| Web framework | Express.js 4.x |
| Database | MongoDB 6+ |
| ODM | Mongoose 7.x |
| Authentication | JWT (jsonwebtoken) |
| Password hashing | bcryptjs |
| Real-time | Socket.io 4.x |
| File uploads | Multer |
| Security | Helmet, CORS |
| Logging | Morgan |
| Dev reload | Nodemon |
