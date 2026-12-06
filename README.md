# Backend_Delta

**Backend** for the Delta project, implemented in **C++** using **Qt** and custom HTTP routing.  
This repository provides the server-side logic and endpoints consumed by the frontend.

> ⚠️ This project is designed to run on **port 8080**.

---

## 🚀 Purpose

This backend handles:

- User authentication (registration, login) via JWT
- RESTful API routes for modules like exams, calendar, forum, problems, dashboard, visualizations, rankings, etc.
- SQLite database operations
- Consistent API responses

---

## 🗂️ Project Structure

```

/
├── CMakeLists.txt              # Build configuration
├── main.cpp                    # Application entry point
├── api.cpp / api.h             # Core HTTP server and routing
├── \*\_routes.cpp / \*\_routes.h   # Routes for each API module
├── jwt\_helper.cpp / .h         # JWT creation and validation
├── database\_manager.cpp / .h   # Database abstraction layer
├── response\_utils.cpp / .h     # API response helpers
└── build/                      # CMake build artifacts (ignored)

````

---

## 🧰 Requirements

- **Qt 6.4+** with the *Core*, *Sql* (SQLite driver) and *HttpServer* modules
  (tested with Qt 6.4 and 6.9; the code switches automatically to the Qt 6.8+ `QHttpHeaders` API)
- **CMake 3.19+**
- A **C++17** compiler

On Debian/Ubuntu: `apt install qt6-base-dev qt6-httpserver-dev qt6-websockets-dev libqt6sql6-sqlite cmake ninja-build g++`

---

## 🛠️ Building & Running

```bash
git clone https://github.com/ramjavii/Backend_Delta.git
cd Backend_Delta
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build

export DELTA_JWT_SECRET="$(openssl rand -hex 32)"   # required in production
./build/RestApiServer
```

The server listens on `http://localhost:8080` and creates `delta.db` (SQLite) on first start.

---

## 🔐 Configuration

| Variable           | Default    | Description |
|--------------------|------------|-------------|
| `DELTA_JWT_SECRET` | *(random)* | HMAC-SHA256 key for signing tokens, at least 32 bytes. If unset, a random key is generated per run and every session is logged out on restart. |
| `DELTA_PORT`       | `8080`     | HTTP port. |
| `DELTA_DB_PATH`    | `delta.db` | Path of the SQLite database file. |

---

## 📡 API overview

All responses are JSON. Errors always look like `{"error": "...", "success": false}` with a matching HTTP status
(`400` bad input, `401` missing/invalid token, `403` not allowed, `404` not found).
Authenticated routes expect `Authorization: Bearer <token>`.

| Area        | Endpoints |
|-------------|-----------|
| Auth        | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /users/me` |
| Dashboard   | `GET /dashboard/stats` |
| Problems    | `GET /problems/difficulty/{difficulty\|all}/{topic\|all}`, `GET /problems/{id}`, `POST /problems/{id}/submit`, `GET /problems/{id}/attempts`, `GET /problems/recommendations/{userId}`, `POST /problems` *(teachers)* |
| Calendar    | `GET /calendar/events/{start}/{end}`, `POST /calendar/events`, `PUT\|DELETE /calendar/events/{id}` *(teachers)* |
| Forum       | `GET\|POST /forum/posts`, `GET /forum/posts/{id}`, `GET\|POST /forum/posts/{id}/comments`, `POST /forum/posts/{id}/vote`, `GET /forum/categories`, `GET /forum/search?q=`, `GET /forum/stats` |
| Leaderboard | `GET /leaderboard?limit=&period=daily\|weekly\|monthly\|all-time` |
| Documents   | `GET /documents`, `POST /documents/uploadExams`, `GET /documents/view/{id}`, `GET /api/exams/{id}/pdf` |

### Roles

Users register as `student` (default) or `teacher`; any other role is rejected.
Teachers can create problems and manage calendar events. XP and coins are awarded only for the
first correct answer to each problem.

### Passwords

New passwords are stored as PBKDF2-HMAC-SHA256 (120k iterations, per-user salt). Accounts created with the
old SHA-256 scheme keep working and are upgraded automatically the next time they log in.
