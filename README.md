# MediSlot Clinic Appointment Booking System

ITUE301 AWDF practical examination, Set B. Enrollment `D25AIML078`, Batch `D`.

## Local setup

Use Node.js 24, npm, and MongoDB. Start a local MongoDB server on `127.0.0.1:27017`. If `mongod` is installed and no MongoDB service is running, open a terminal in the repository root and run these commands.

```sh
mkdir -p .mongodb
mongod --dbpath .mongodb --bind_ip 127.0.0.1 --port 27017
```

On PowerShell, use `New-Item -ItemType Directory -Force .mongodb` for the directory creation step. Keep the MongoDB terminal open while using the backend.

Create `backend/.env` and `frontend/.env` from their respective `.env.example` files if the local copies are missing. The backend uses `MONGO_URI`, `JWT_SECRET`, and `PORT`. Generate a private replacement for the `JWT_SECRET` placeholder with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. The frontend uses `VITE_API_URL` for the backend base URL. Keep local `.env` files out of Git.

Run each app in its own terminal from the repository root.

```sh
cd backend
npm ci
npm start
```

```sh
cd frontend
npm ci
npm run dev
```

The frontend defaults to `http://localhost:5173` and the backend defaults to `http://localhost:5000`. Run `npm run build` from `frontend` to create a production build. The initialization milestone provides a frontend starter page and a backend startup that connects to MongoDB.
