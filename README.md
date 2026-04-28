# STAREast Conference Manager API

REST API for managing the STAREast conference: attendee registration, talk scheduling, personal roadmaps, ratings, and role management.

Built with **Node.js + Express**, using an **in-memory database** (no persistence between restarts).

---

## Quick Start

```bash
npm install
npm start
```

The server starts on **port 3002** by default.

| URL | Description |
|-----|-------------|
| `http://localhost:3002/api/docs` | Swagger UI (interactive docs) |
| `http://localhost:3002/api/docs.json` | Raw OpenAPI JSON |

Override the port with the `PORT` environment variable:

```bash
PORT=4000 npm start
```

---

## Seed Accounts

The following accounts are pre-loaded on every startup:

| Role | Email | Password |
|------|-------|----------|
| admin | admin@stareast.com | admin123 |
| speaker | jane@stareast.com | speaker123 |
| attendee | john@stareast.com | attendee123 |

Two sample talks and one rating are also seeded.

---

## Authentication

All protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer <token>
```

Obtain a token via `POST /api/auth/login`.

### Roles

| Role | Capabilities |
|------|-------------|
| `admin` | Full access: manage users, promote to speaker, full talk CRUD |
| `speaker` | View own assigned talks and ratings received |
| `attendee` | Self-register, manage personal roadmap, submit ratings |

---

## API Endpoints

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | — | Register as a new attendee |
| POST | `/login` | — | Login and receive JWT token |
| POST | `/logout` | Any | Revoke current token |
| POST | `/reset-password` | Any | Change own password |

### Users — `/api/users`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | admin | List/search all users (`?search=&role=`) |
| GET | `/:id` | admin or self | Get user by ID |
| PUT | `/:id` | self | Update own profile (name, bio, photo, socialLinks) |
| PATCH | `/:id/role` | admin | Promote/demote user role (`speaker` or `attendee`) |

### Talks — `/api/talks`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | — | List talks (`?title=&speakerId=&track=&day=`) |
| GET | `/schedule` | — | Schedule grid grouped by day and sorted by time |
| GET | `/:id` | — | Talk detail with speaker info and average rating |
| POST | `/` | admin | Create a new talk |
| PUT | `/:id` | admin | Update a talk |
| DELETE | `/:id` | admin | Delete a talk (cascades to roadmaps and ratings) |
| PATCH | `/:id/speaker` | admin | Assign a speaker to a talk |
| POST | `/:id/ratings` | attendee | Submit a rating (must have talk in roadmap) |

### Roadmap — `/api/roadmap`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/` | Any | View personal roadmap with conflict detection |
| POST | `/talks/:talkId` | Any | Add a talk to roadmap |
| DELETE | `/talks/:talkId` | Any | Remove a talk from roadmap |

### Ratings — `/api/ratings`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| PUT | `/:id` | attendee | Edit own rating |
| DELETE | `/:id` | attendee | Delete own rating |

### Speakers — `/api/speakers`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/:id` | — | Public speaker profile (bio, photo, social links) |
| GET | `/:id/talks` | — | Talks assigned to the speaker |
| GET | `/:id/ratings` | speaker or admin | Ratings received on own talks |

---

## Project Structure

```
stareast-conference-manager/
├── package.json
├── swagger.yaml              # OpenAPI 3.0 specification
└── src/
    ├── index.js              # Express app entry point + Swagger UI
    ├── db.js                 # In-memory database with seed data
    ├── middleware/
    │   └── auth.js           # JWT authentication + role authorization
    └── routes/
        ├── auth.js           # Registration, login, logout, password reset
        ├── users.js          # User management
        ├── talks.js          # Talk CRUD and schedule
        ├── roadmap.js        # Personal roadmap + conflict detection
        ├── ratings.js        # Talk ratings
        └── speakers.js       # Speaker profiles and feedback
```

---

## Business Rules

- **Ratings**: An attendee must save a talk to their roadmap before rating it. One rating per attendee per talk.
- **Conflict detection**: Adding a talk to a roadmap automatically detects time overlaps on the same day and returns them in the response.
- **Role promotion**: Only admins can promote an attendee to speaker or demote back. Admin role cannot be changed.
- **Talk deletion**: Deleting a talk removes it from all roadmaps and deletes all associated ratings.
- **Speaker assignment**: A user must have the `speaker` role to be assigned to a talk.
