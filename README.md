<div align="center">

# Realtime Chat App

A full-stack, one-to-one chat app with realtime messaging, packaged with Docker and deployed through a CI/CD pipeline.

[![CI](https://github.com/KUSHAL-KARKI/CHAT-APP/actions/workflows/ci.yml/badge.svg)](https://github.com/KUSHAL-KARKI/CHAT-APP/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socketdotio&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

### [Live demo → chat-app-m74z.onrender.com](https://chat-app-m74z.onrender.com/)

<sub>Hosted on a free tier, so the first load after a period of inactivity can take about a minute.</sub>

</div>

> **Try it:** create two accounts (use a normal window and a private window) and watch messages arrive instantly, with no page reload.

## Contents

[Screenshots](#screenshots) · [Features](#features) · [Tech stack](#tech-stack) · [Architecture](#architecture) · [CI/CD](#cicd) · [Design decisions](#design-decisions) · [Security](#security) · [Challenges and fixes](#challenges-and-fixes) · [What I learned](#what-i-learned) · [API](#api-overview) · [Run locally](#run-locally) · [Deployment](#deployment) · [Limitations and roadmap](#limitations-and-roadmap)

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/login.png" alt="Login page"><br><sub>Login</sub></td>
    <td align="center"><img src="docs/screenshots/signup.png" alt="Sign up page"><br><sub>Sign up</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/chats.png" alt="Chat conversation"><br><sub>Conversation </sub></td>
    <td align="center"><img src="docs/screenshots/dashboard.png" alt="Mobile view"><br><sub>Dashboard</sub></td>
  </tr>
</table>

## Features

- Sign up and log in with bcrypt-hashed passwords and a JWT stored in an httpOnly cookie
- Realtime messages and online status with Socket.IO
- Socket connections authenticated from the login cookie; each user joins a private room, so multiple tabs work
- Session verified by the server on every page load (`/api/auth/me`), so the UI never trusts stale client state
- Input validation, protected API routes, and consistent error messages
- User search and generated letter avatars

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React, Vite, Tailwind CSS, daisyUI, Zustand, React Router |
| Backend | Node.js, Express, Socket.IO, JWT, bcryptjs |
| Database | MongoDB with Mongoose (MongoDB Atlas in production) |
| DevOps | Docker, Docker Compose, GitHub Actions, Render |

## Architecture

In production a multi-stage Docker build compiles the React app, and one Express process serves the static files, the REST API, and the WebSocket from a single origin.

```mermaid
flowchart LR
    B["Browser<br/>React app"] -- "HTTPS + WebSocket" --> S["Express server<br/>REST API, Socket.IO, static files"]
    S --> D[("MongoDB Atlas")]
```

**Sending a message:** the client calls `POST /api/messages/send/:id`. The server validates the input, saves the message, and emits it to the receiver's Socket.IO room. If the receiver has that conversation open, the message appears immediately; otherwise it is loaded from the database when they open it.

## CI/CD

```mermaid
flowchart LR
    A["Push to main"] --> B["GitHub Actions CI<br/>lint, build, Docker smoke test"]
    B -- "all checks pass" --> C["Render builds the<br/>Dockerfile and deploys"]
    B -- "any check fails" --> D["No deploy"]
```

- **CI** runs on every push and pull request: it lints and builds the frontend, syntax-checks the backend, then starts the full Docker Compose stack (app and MongoDB) and waits until the app reports healthy.
- **CD** is handled by Render, which builds the Dockerfile and deploys `main` only after all CI checks pass.

## Design decisions

- **Single origin.** Serving the frontend from Express avoids CORS and third-party cookie problems, and means one service to deploy.
- **Cookie-based auth.** The token lives in an httpOnly cookie, so client code never touches it. API routes and the Socket.IO handshake verify the same cookie.
- **Server is the source of truth for the session.** The app asks `/api/auth/me` on load instead of trusting data saved in the browser, so an expired or invalid login can never look valid in the UI.
- **Rooms for realtime.** Each user joins a room named after their id. Emitting to the room reaches every open tab, and an online count per user keeps the presence indicator correct.
- **Health checks.** `/api/health` lets Docker Compose, CI, and Render know when the app is really ready, not just started.
- **Small production image.** A multi-stage build leaves dev dependencies and frontend sources out of the final image, and the app runs as a non-root user.

## Security

- Passwords hashed with bcrypt; the login endpoint returns the same error for an unknown user and a wrong password
- JWT in an `httpOnly`, `sameSite=strict` cookie, with the `secure` flag enabled outside development
- Socket.IO connections rejected unless the cookie holds a valid token; the user id comes from the token, never from client input
- Request validation on signup, login, and messages (types, lengths, valid ids, existing receiver)
- Secrets come from environment variables only: `.env` files are git-ignored and excluded from the Docker image
- Container runs as a non-root user

## Challenges and fixes

| Problem | Cause | Fix |
|---|---|---|
| Anyone could receive another user's messages over sockets | The server trusted a `userId` sent in the socket query string | Verify the JWT cookie in a Socket.IO middleware and take the id from the token |
| Messages only appeared after a reload | The cookie parsing function didn't exist in the installed major version of the `cookie` package, so every socket was rejected as unauthorized | Read the server-side error, checked the package's real exports, and used the correct function |
| Messages showed up in the wrong chat | The listener added every incoming message to the open conversation | Only append messages from the open conversation, and fix the effect's dependencies |
| Login state could be stale or corrupt | The user was stored in `localStorage` and trusted | Added `/api/auth/me` and load the session from the server |
| Login crashed for unknown usernames | The password was compared before checking that the user existed | Check the user first and return one generic error |
| CI smoke test failed intermittently | `curl` hit the published port before Node was listening, and a reset connection is not retried by default | Added a container health check, `docker compose up --wait`, and `--retry-all-errors` |
| Letter avatars rendered cut off | daisyUI styles the direct child of `.avatar` and removed the centering | Moved the centering to an inner element |

## What I learned

- **Authentication:** how cookies, JWTs, and sessions fit together, why httpOnly cookies beat `localStorage` for tokens, and how `sameSite` and `secure` affect where cookies are sent
- **Realtime systems:** authenticating WebSocket handshakes, using rooms, handling several tabs per user, and keeping React effects free of stale closures
- **Docker:** layer caching, multi-stage builds, `.dockerignore`, container networking, volumes, and health checks
- **CI/CD:** writing GitHub Actions workflows, running a real stack in CI, and gating deployments on checks
- **Debugging method:** reproduce the problem, read the actual error, and check the library's real behavior instead of guessing
- **Deployment:** environment variables and secrets, MongoDB Atlas, and what changes between development and production

## API overview

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create an account |
| POST | `/api/auth/login` | No | Log in and set the cookie |
| POST | `/api/auth/logout` | No | Clear the cookie |
| GET | `/api/auth/me` | Yes | Current user from the session |
| GET | `/api/users` | Yes | Users for the sidebar |
| GET | `/api/messages/:id` | Yes | Conversation with a user |
| POST | `/api/messages/send/:id` | Yes | Send a message |
| GET | `/api/health` | No | Health check |

Socket events: the server emits `getOnlineUsers` (list of online user ids) and `new message` (to the receiver's room).

## Run locally

### With Docker

```bash
echo "JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")" > .env
docker compose up --build
```

Open http://localhost:3000

### Without Docker

```bash
# backend
cd backend
cp .env.example .env     # fill in the values
npm install
npm run dev

# frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### Environment variables (`backend/.env`)

| Name | Description |
|---|---|
| `PORT` | Server port (default 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random secret used to sign login tokens |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Allowed frontend origin, for example `http://localhost:5173` |

## Deployment

The app runs as a single Docker web service on Render, with MongoDB Atlas as the database.

1. **MongoDB Atlas:** create a free cluster, add a database user, allow network access, and copy the connection string (with a database name).
2. **Render:** create a Web Service from this repository using the Docker runtime, and set the health check path to `/api/health`.
3. **Environment variables:** `NODE_ENV=production`, `MONGODB_URI`, a new random `JWT_SECRET`, and `CLIENT_URL` set to the service URL. Render provides `PORT` itself.
4. **Auto-deploy:** set to *After CI Checks Pass*, so a failing build never reaches production.

## Project structure

```text
.
├── backend/
│   ├── controller/      request handlers
│   ├── middleware/      JWT route protection
│   ├── model/           Mongoose schemas
│   ├── routes/          API routes
│   ├── socket/          Socket.IO setup and auth
│   └── index.js
├── frontend/src/
│   ├── components/
│   ├── context/         auth and socket providers
│   ├── hooks/
│   ├── pages/
│   └── store/           Zustand state
├── Dockerfile
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Limitations and roadmap

**Current limitations**

- One-to-one chats only (no groups), and no unread badges or message pagination yet
- Online presence is kept in server memory, so it works for a single instance; scaling out would need a shared adapter such as Redis
- Tokens last 15 days with no refresh or revocation
- No rate limiting or security headers yet
- Automated checks cover linting, the build, and a containerized smoke test, but there are no unit or integration tests yet
- Free-tier hosting means a cold start after inactivity

**Roadmap**

- Message pagination and unread badges
- Rate limiting and security headers
- Automated tests for the API and socket events
- Redis adapter for multi-instance realtime

## Author

**Kushal Karki** · [GitHub](https://github.com/KUSHAL-KARKI)