# Modern Landing Page Backend with Authentication

This project includes a complete Node.js backend using Express for the landing page with user authentication.

## What is included

- `server.js` - Express server with authentication
- `package.json` - project dependencies and startup scripts
- `.gitignore` - ignores `node_modules` and submissions data
- `submissions.json` (generated at runtime) - stores incoming contact form submissions
- `submissions.db` - SQLite database for submissions and users
- `index.html` - main landing page
- `signup.html` - user registration page
- `login.html` - user login page
- `dashboard.html` - protected dashboard for logged-in users
- `submissions.html` - admin page to view contact form submissions

## Features

### Authentication System
- User registration with email validation
- Secure password hashing with bcrypt
- Session-based authentication
- Protected routes for logged-in users
- User dashboard with personalized welcome message
- Logout functionality
- **Authentication Protection**: "Get Started" button requires login

### Database
- SQLite database with two tables:
  - `submissions` - contact form data
  - `users` - user authentication data

## Authentication Protection

The website now includes authentication protection:

- **"Get Started" Button**: Requires user to be logged in before accessing dashboard
- **Dashboard Route**: Protected with `requireAuth` middleware
- **Check Auth API**: `GET /api/check-auth` returns authentication status

### How Authentication Protection Works

1. User clicks "Get Started" button on homepage
2. Frontend calls `/api/check-auth` to verify login status
3. If logged in → redirect to `/dashboard`
4. If not logged in → show alert and redirect to `/login`
5. Dashboard route is protected server-side with `requireAuth` middleware

## Run locally

1. Open a terminal in `c:\Users\DELL\OneDrive\Desktop\web1`
2. Run `npm install`
3. Run `npm start`
4. Open `http://localhost:3000`

## Authentication APIs

### Signup
```
POST /api/signup
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

### Login
```
POST /api/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

### Logout
```
POST /api/logout
```

### Get Current User
```
GET /api/user
```

### Check Authentication Status
```
GET /api/check-auth
Response: { loggedIn: true/false, user?: { id, name } }
```

## Pages

- `/` - Main landing page
- `/signup` - User registration
- `/login` - User login
- `/dashboard` - Protected dashboard (requires authentication)
- `/submissions` - View contact form submissions

## Contact form backend

The contact form submits to `POST /api/contact` and saves messages to `submissions.json` and SQLite (`submissions.db`).

## View submissions

Visit `http://localhost:3000/submissions` to view all contact form submissions in a table format.

## Email notifications

The backend can also send contact notifications by email. Create a `.env` file with the following values:

```text
GMAIL_USER=your-gmail@gmail.com
GMAIL_APP_PASSWORD=your-app-password
EMAIL_TO=owner@example.com
```

If Gmail is not configured, form submissions are still saved locally.

## Security Notes

- Passwords are hashed using bcrypt
- Sessions are stored server-side
- Email validation prevents duplicate registrations
- Protected routes require authentication
- Input validation on both client and server side
