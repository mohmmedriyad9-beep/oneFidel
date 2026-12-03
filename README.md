# OneFidel — Environment (React + Laravel + MySQL)

## Structure
- `frontend/`: React + Vite + TypeScript + Tailwind CSS v4 (Strict Light Mode, 5-color palette, Plus Jakarta Sans)
- `backend/`: Laravel 12 API + MySQL

## Quick Start

### 1. MySQL Database
Create the database and set your MySQL credentials in `backend/.env`:
```sql
CREATE DATABASE onefidel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Laravel)
```powershell
cd backend
& "C:\xampp\php\php.exe" artisan migrate
& "C:\xampp\php\php.exe" artisan serve
```
API runs at `http://127.0.0.1:8000` (`/api/health`).

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
App runs at `http://localhost:5173` (proxies `/api` to Laravel `http://127.0.0.1:8000`).
