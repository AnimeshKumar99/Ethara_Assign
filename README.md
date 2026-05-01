# Team Task Manager

A production-ready full-stack web application for managing team tasks, projects, and progress tracking.

## ⚡ Tech Stack

* **Frontend:** React.js (Vite), Tailwind CSS, React Router, React Beautiful DND
* **Backend:** Node.js, Express.js, Mongoose, JWT, Joi
* **Database:** MongoDB
* **Deployment:** Railway Ready

## 📌 Core Features

* **Authentication:** Signup/Login with JWT & password hashing (bcrypt)
* **RBAC:** Admin and Member roles
* **Projects:** Create projects, add members, track progress
* **Kanban Board:** Drag & drop tasks between 'Todo', 'In Progress', and 'Done'
* **Task Management:** Assign tasks, set due dates, track overdue tasks
* **Dashboard:** Visual overview of tasks and projects

## 🚀 Getting Started

### 1. Prerequisites
* Node.js (v18+)
* MongoDB (Local or Atlas)

### 2. Environment Variables

**Backend (`backend/.env`)**
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/team_task_manager
JWT_SECRET=supersecretjwtkeyforauth
```

**Frontend**
The frontend uses `http://localhost:5000/api` by default. To change this for production, update `frontend/src/services/api.js`.

### 3. Installation

**Backend Setup**
```bash
cd backend
npm install
npm run dev
```

**Frontend Setup**
```bash
cd frontend
npm install
npm run dev
```

## 🌐 Deployment (Railway)

This project is structured as a monorepo and can be easily deployed to Railway.

1. Create an account on [Railway](https://railway.app/).
2. Create a new project and provision a **MongoDB** database.
3. Connect your GitHub repository.
4. **Deploy Backend:**
   * Go to Settings > Build > Root Directory and set it to `/backend`.
   * Add Environment Variables (`MONGO_URI`, `JWT_SECRET`, `PORT`).
   * Add a custom domain.
5. **Deploy Frontend:**
   * Before deploying, update `frontend/src/services/api.js` to point to your new backend URL.
   * Add a new service from the same repo.
   * Set Root Directory to `/frontend`.
   * Railway will auto-detect Vite and deploy it.

## 📝 API Endpoints

### Auth
* `POST /api/auth/register` - Register a new user
* `POST /api/auth/login` - Login user
* `GET /api/auth/me` - Get current user profile
* `GET /api/auth/users` - Get all users

### Projects
* `POST /api/projects` - Create a project (Admin)
* `GET /api/projects` - Get projects for logged-in user
* `GET /api/projects/:id` - Get specific project details
* `PUT /api/projects/:id` - Update project (Admin)
* `DELETE /api/projects/:id` - Delete project (Admin)

### Tasks
* `POST /api/tasks` - Create a task (Admin)
* `GET /api/tasks` - Get tasks (filterable by `projectId`)
* `PUT /api/tasks/:id` - Update task status/details (Admin & Member)
* `DELETE /api/tasks/:id` - Delete task (Admin)

## 👤 Sample Test Data

You can register two accounts to test RBAC:
1. **Admin:** `admin@test.com` (Role: Admin)
2. **Member:** `member@test.com` (Role: Member)

Assign tasks from the Admin dashboard and move them across the Kanban board!
