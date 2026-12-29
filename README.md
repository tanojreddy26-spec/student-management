# Secure Student Management System (React + Express + JWT)

A complete beginner-friendly implementation of the supplied 20-page practical tutorial. It includes a React/Vite frontend, Express REST API, bcrypt password hashing, JWT authentication, protected student endpoints, and a Postman collection.

## Requirements

- Node.js 18 or newer (Node.js 20 LTS or newer recommended)
- npm
- VS Code (recommended)

## Project structure

```text
jwt-student-app/
├── backend/
│   ├── src/server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/App.jsx
│   ├── src/App.css
│   ├── src/main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── postman/
│   └── Student-Management-API.postman_collection.json
└── README.md
```

## Run it in VS Code

### 1. Open the project

Extract the ZIP and open the `jwt-student-app` folder in VS Code.

### 2. Configure and start the backend

Open Terminal 1:

```bash
cd backend
npm install
```

Create your local environment file:

- Windows PowerShell: `Copy-Item .env.example .env`
- macOS/Linux: `cp .env.example .env`

Open `backend/.env` and replace `JWT_SECRET` with a long random secret (at least 32 characters). Example only:

```env
PORT=5000
JWT_SECRET=change-this-to-a-long-random-secret-value-123456
JWT_EXPIRES_IN=1h
CLIENT_ORIGIN=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

Expected message: `Backend running at http://localhost:5000`

### 3. Start the frontend

Open Terminal 2 in VS Code:

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### 4. Sign in

| Field | Demo value |
|---|---|
| Username | `admin` |
| Password | `admin123` |

After login, you can view the sample student records, add a student, delete a student, refresh the list, and log out.

## API reference

All URLs below use `http://localhost:5000` as the base URL.

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | None | Check whether the API is running |
| POST | `/api/login` | None | Validate credentials and return a JWT |
| GET | `/api/students` | Bearer JWT | List student records |
| POST | `/api/students` | Bearer JWT | Add a student |
| DELETE | `/api/students/:id` | Bearer JWT | Delete a student |

Login request body:

```json
{"username":"admin","password":"admin123"}
```

Add-student request body:

```json
{"name":"Anil","course":"NodeJS"}
```

For protected endpoints, send this header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

Import `postman/Student-Management-API.postman_collection.json` into Postman to run the included requests. Run the Login request first; its test script stores the token for subsequent requests.

## Notes and limitations

- This is a teaching/demo project, not a production authentication system.
- User and student data are held in memory. They reset when the backend restarts. A database such as MongoDB or MySQL is needed for persistence.
- The demo user is initialized at backend startup; its password is hashed with bcrypt.
- The frontend stores the access token in `localStorage` to match the supplied tutorial. JavaScript can read localStorage, so an XSS vulnerability could expose the token. Production systems should consider secure HttpOnly cookies, CSRF protections where applicable, HTTPS, stronger validation, role/ownership authorization, audit logging, and persistent storage.
- The JWT secret must remain on the backend and must never be placed in frontend code or committed to source control.
- Logging out removes the token from this browser. A stateless JWT remains valid until expiry unless server-side revocation is implemented.

## Troubleshooting

**`JWT_SECRET must be set`** — Ensure `backend/.env` exists and has a secret at least 32 characters long.

**`Network Error` in the browser** — Confirm the backend is running on port 5000 and `CLIENT_ORIGIN` is `http://localhost:5173`.

**`EADDRINUSE` / port already in use** — Stop the process already using the port, or change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env` consistently.

**`Cannot find module`** — Run `npm install` inside the relevant `backend` or `frontend` folder.

**401 / 403 response** — Log in again. Protected requests require `Authorization: Bearer <token>`; an expired or invalid token is rejected.

**Student records disappeared** — This demo uses in-memory storage; restarting the backend resets the sample data.
