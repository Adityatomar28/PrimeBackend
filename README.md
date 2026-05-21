# PRIME Task Manager

PRIME is a complete, production-ready MERN Task Management application featuring a highly scalable **Node.js + Express + MongoDB** REST API backend and a stunning, responsive **React.js + Tailwind CSS (v4) + React Router + Axios** Glassmorphic frontend dashboard.

---

## Key Features

- **Authentication System**:
  - Secure signup & login using `bcryptjs` password hashing.
  - State-of-the-art JWT access token generation and authorization headers.
  - Auto-session recovery on refresh and JWT persistence in `localStorage`.
- **Protected Routes**:
  - Guarded frontend dashboard view using reusable `<ProtectedRoute>` components.
  - Automatic redirect to `/login` if token validation fails.
- **Role-Based Access Control (RBAC)**:
  - Default `user` roles: Can create, update, delete, search, page, and filter only their own tasks.
  - Dedicated `admin` roles: Admin bypass logic grants complete read/write access to all tasks across all users. Renders Admin badges in the dashboard.
- **Query Builder Engine**:
  - Full-text search on task titles and descriptions.
  - Status filters (All, Pending, Completed).
  - Multi-property sorting (e.g., newest/oldest first, title alphabetical).
  - Page-by-page MongoDB pagination with count-based metadata.
- **Industrial Security Best Practices**:
  - `helmet` security headers, `cors` domain constraints, and `express-rate-limit` request throttling.
  - Input validation sanitization and automated escaping against XSS injections.
  - NoSQL injection prevention with `express-mongo-sanitize`.
  - Global error interception middleware capturing CastErrors, duplicate key violations, and validation errors.
- **System Health Check**:
  - Dedicated health checks at `GET /api/v1/health`.
- **Premium Glassmorphic React Frontend**:
  - Dark mode themed with glowing floating backdrop elements, micro-animations, custom scrollbars, toast notifications deck, skeleton loading states, empty state illustrations, and responsive layout collapsing sidebar to hamburger menus on mobile.
- **Developer Assets**:
  - Complete API collection JSON file for Postman testing.

---

## Folder Architecture

The project strictly follows a scalable monorepo structure separating backend and frontend concerns:

### Backend Structure (`/backend`)
```text
backend/
 ├── src/
 │    ├── config/      # DB connections, environment validation, swagger specs
 │    ├── controllers/ # MVC controller routers (Auth & Task operations)
 │    ├── middlewares/ # Auth checks, RBAC validations, Error handlers
 │    ├── models/      # Mongoose database models (User & Task schemas)
 │    ├── routes/      # API route registries (endpoints mappings)
 │    ├── services/    # Business logic services (hashing, query builders)
 │    ├── validations/ # Input validators schemas (express-validator rules)
 │    ├── utils/       # Helper classes, error envelopes, system constants
 │    ├── app.js       # Express App registrations
 │    └── server.js    # Boot entry point
 ├── .env              # Backend environment variables
 ├── Dockerfile        # Production Docker configuration
 ├── package.json      # Backend dependencies and scripts
 └── prime-taskmanager.postman_collection.json # API collection for Postman
```

### Frontend Structure (`/frontend`)
```text
frontend/
 ├── src/
 │    ├── components/ # TaskCard, SkeletonLoader, EmptyState, ProtectedRoute, ErrorBoundary
 │    ├── context/    # AuthContext (session state provider)
 │    ├── pages/      # Login, Register, Dashboard
 │    ├── services/   # api.js (Axios base instance & interceptor)
 │    ├── App.jsx     # Route mappings and global toaster mounting
 │    ├── index.css   # Tailwind import styles and glassmorphism helpers
 │    └── main.jsx    # React rendering mount point
 ├── index.html       # Vite root entry
 ├── vite.config.js   # Vite server settings (port 3000)
 ├── tailwind.config.js
 └── postcss.config.js
```

---

## Technology Stack

- **Frontend**: React.js, Tailwind CSS v4, Axios, React Router v6, React Hot Toast, Lucide Icons.
- **Backend**: Node.js, Express.js, Mongoose, JWT, bcryptjs, Helmet, Express Rate Limit, Express Mongo Sanitize, Morgan.
- **Database**: MongoDB (Local or MongoDB Atlas Cloud).
- **Environment**: Docker, Docker Compose.

---

## Environment Variables

Create a `.env` file in the [backend](file:///Users/aditya/Desktop/Prime/backend) directory:

```env
# Server Configuration
PORT=5050
NODE_ENV=development

# Database Configuration
MONGO_URI=mongodb://localhost:27017/taskmanager

# Authentication Configuration
JWT_SECRET=your_complex_jwt_secret_key_should_be_long_and_secure_321654
JWT_EXPIRES_IN=1d

# Security Constraints
CORS_ORIGIN=*
```

---

## Quick Start Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB running locally (default port `27017`) or Atlas URI string.

### 1. Installation
Install root coordinating dependencies, backend, and frontend dependencies with one command:

```bash
npm run install:all
```

### 2. Running the Application (Development Mode)
Boot both the Node.js API server and the React Vite dev server concurrently from the root directory:

```bash
# Starts Express on http://localhost:5050 and Vite on http://localhost:3000 (or 3001 if port is busy)
npm run dev
```

*   **Frontend Dashboard**: Open `http://localhost:3000` (or `http://localhost:3001`)
*   **Backend API**: Serves on `http://localhost:5050`
*   **System Health Check**: Call `http://localhost:5050/health`

### 3. Production Deployment Build
Compile React assets and serve them statically via the Express backend:

```bash
# Compiles React JSX and Tailwind static bundles
npm run build:frontend

# Starts production Express server from the root directory
npm start
```

---

## API Endpoints Spec

### Authentication (`/api/v1/auth`)
*   `POST /register` - Registers a new user. Returns JWT token and User context.
*   `POST /login` - Log in user. Returns JWT token and User context.
*   `GET /me` - Returns active authenticated user context. Requires JWT.

### Task Management (`/api/v1/tasks`)
*   `POST /` - Creates a new task. Requires JWT.
*   `GET /` - Fetches paginated tasks. Supports `page`, `limit`, `sort`, `search`, `status` filters, and `userId` (Admin only). Requires JWT.
*   `PUT /:id` - Updates task status, title, description. Requires JWT.
*   `DELETE /:id` - Deletes a task. Requires JWT.

### Health Status
*   `GET /api/v1/health` - Check health status of API server and db connectivity.

---

## Scalability & Production Architecture

This project is architected to scale horizontally as traffic and task loads grow. Below is the blueprint for transitioning the monolithic codebase to a highly available, fault-tolerant distributed system.

### Production Deployment Design

```mermaid
graph TD
    Client[Client / SPA] -->|HTTPS Requests| ALB[AWS ALB / Nginx Gateway]
    ALB -->|Route Auth API| AuthSvc[Auth Microservice]
    ALB -->|Route Tasks API| TaskSvc[Task Microservice]
    
    AuthSvc -->|Verify & Store Users| UserDB[(MongoDB User Replica Set)]
    TaskSvc -->|CRUD Tasks| TaskDB[(MongoDB Sharded Task Cluster)]
    
    TaskSvc -->|Cache Active Queries| RedisSvc[(Redis Cache Cluster)]
    TaskSvc -->|Publish Actions| Broker[RabbitMQ / Kafka Message Broker]
    
    Broker -->|Consume Logs| LoggingSvc[Audit & Reporting Service]
```

### Architectural Scaling Strategies

#### 1. Load Balancing & Horizontal Clustering
*   **Stateless Monolith**: Since JWTs are issued, validated, and processed statelessly on every request, backend servers do not maintain local session states. 
*   **Node.js Clustering**: Implement PM2 or Docker-container replication to run a single instance per CPU core on host systems.
*   **Reverse Proxy**: Deploy AWS ALB (Application Load Balancer) or Nginx upstream configs to distribute client requests across active Node runtime nodes using Round-Robin scheduling.

#### 2. Distributed Caching (Redis)
*   **Query Cache Layer**: Cache the result of frequent task listing queries (`GET /api/v1/tasks`) using a Redis cluster. Use cache keys keyed on the query params and the authenticated user's ID: `tasks:user_id:page:limit:search`.
*   **Write-Through / Eviction Strategy**: Evict corresponding user cache keys whenever a task is created, modified, or deleted (`POST`, `PUT`, `DELETE`) to ensure immediate data consistency (cache invalidation).

#### 3. Database Scaling & Optimization
*   **Replica Sets**: Configure a MongoDB Replica Set containing 1 Primary and 2 Secondary nodes to automate failover and isolate read queries to secondaries if necessary.
*   **Sharding Scheme**: Shard the `tasks` collection across a distributed MongoDB cluster using a hashed Shard Key based on the `user` field (`user: "hashed"`). This ensures database writes are uniformly distributed across multiple physical shards as workspace memberships expand.
*   **Index Tuning**: Build secondary compound indices (e.g., `{ user: 1, status: 1 }` and `{ createdAt: -1 }`) to ensure query times remain O(log N).

#### 4. Asynchronous Processing & Decoupling
*   **Message Broker**: Integrate RabbitMQ or Apache Kafka to queue long-running or non-blocking processes (e.g., generating weekly completion digests, dispatching system health warning emails).
*   **Audit Logging**: Offload activity logging pipelines to dedicated background workers, keeping API HTTP execution times low and responsive.

---

## Docker Container Deployment

You can deploy the app using Docker Compose to orchestrate both the Node backend and a Mongo container:

```bash
# Build and run containers
docker-compose up --build
```

---

## Postman API Collection
The workspace includes a complete Postman collection for manual test runs:
[prime-taskmanager.postman_collection.json](file:///Users/aditya/Desktop/Prime/backend/prime-taskmanager.postman_collection.json)

Import the file into Postman, configure the environment base URL to `http://localhost:5050/api/v1`, and login to automatically set environment JWT variables for subsequent requests.
