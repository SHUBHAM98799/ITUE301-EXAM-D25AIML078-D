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

To seed and start the backend, run these commands from the repository root.

```sh
cd backend
npm ci
npm run seed
npm start
```

The seed creates three demo doctors, including one unavailable doctor, and prints the passwords for `patient@medislot.test` and `doctor@medislot.test`. Run it against your local database. Each seed run resets those demo passwords and restores the three demo doctor records to their original values.

Start the frontend in a separate terminal from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

The frontend defaults to `http://localhost:5173` and the backend defaults to `http://localhost:5000`. Run `npm run build` from `frontend` to create a production build.

## Task 2 production build

Both measurements use Vite's production build with the appointment API integration in place. The comparison changes only how `DoctorPanel` is imported and rendered. Sizes are raw bytes from the files in `frontend/dist/assets`.

| DoctorPanel loading | Main JavaScript | DoctorPanel chunk |
| --- | ---: | ---: |
| Eager | 270,238 bytes | Included in main |
| Lazy | 271,894 bytes | 327 bytes |

The lazy build's main file is 1,656 bytes larger for this small panel. The split adds dynamic import and preload handling, and the panel's separate chunk is requested only when an authorized doctor opens `/doctor`.

Keep MongoDB and the backend running. From `frontend`, build and start the production preview.

```sh
npm run build
npm run preview -- --strictPort
```

Open `http://localhost:4173/` in Chrome. In DevTools → Network, enable **Disable cache** and **Preserve log**, and select **Slow 3G**. Filter by `DoctorPanel` and reload on the sign-in page. The filtered list should be empty. Sign in as the seeded doctor to open `/doctor`, then check that the separate `DoctorPanel-*.js` request appears. If your Chrome version uses different preset names, create a custom profile named Slow 3G with 500 kbit/s download and upload and 400 ms latency. Keep the Network request list visible when capturing evidence.

## API

Use the base URL `http://localhost:5000/api/v1`. Send JSON for requests with a body. For protected routes, send the login token as `Authorization: Bearer <token>`. Tokens expire after one hour.

| Method | Path | Access | Request body or result |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | `name`, `email`, `password`, `phone`. Creates a patient and returns their profile. |
| POST | `/auth/login` | Public | `email`, `password`. Returns `data.user` and `data.token`. |
| GET | `/doctors` | Public | Lists doctors with fees and availability. Sets `X-Cache` to `MISS` or `HIT`. |
| PATCH | `/doctors/:id` | Doctor | Toggles the doctor's availability and clears the doctor list cache. |
| POST | `/appointments` | Patient | `doctorId`, `date`, `timeSlot`, `visitType`. Returns the booking. |
| GET | `/appointments/my` | Patient | Lists the patient's appointments, newest date first. |
| PATCH | `/appointments/:id/cancel` | Patient owner | Cancels a booked appointment. |
| PATCH | `/appointments/:id/status` | Doctor | `status`. Advances the appointment by one step. |

Success responses use `{ success: true, data }`. Errors use `{ success: false, message }`. Use MongoDB `_id` in URL parameters. Booking with a date such as `2030-01-15` stores that day at midnight UTC. The available slots run from `09:00` through `12:30` in 30-minute steps. The visit type defaults to `in-person`. For `video`, the server charges 80% of the consultation fee rounded to the nearest rupee.

Bookings progress from `booked` to `checked-in`, then `in-consultation`, then `completed`. Only a `booked` appointment can be cancelled. The `unique_active_slot` partial unique index covers all four non-cancelled statuses, so MongoDB rejects simultaneous bookings for the same slot and allows rebooking after cancellation. This index uses MongoDB 6.0 or newer.

### Richardson Maturity Model

The API is Level 2 because it uses resource URLs, HTTP methods, and HTTP status codes to convey outcomes.
Responses contain no hypermedia links for discovering available actions.

## Task 5 cache timings

The doctor list uses the `doctors:all` key with a 60-second TTL. A successful availability toggle clears the key, so the next request reads the latest data from MongoDB.

Measured with Postman CLI 1.75.0 against one local backend and an isolated local MongoDB database. The first pair started with an empty cache. Successful doctor toggles cleared the cache between pairs, and the second toggle restored the original availability.

| GET /api/v1/doctors | Pair 1 | Pair 2 | Pair 3 | Average |
| --- | ---: | ---: | ---: | ---: |
| `X-Cache: MISS` | 6 ms | 3 ms | 2 ms | 3.67 ms |
| `X-Cache: HIT` | 2 ms | 1 ms | 2 ms | 1.67 ms |

Cache hits averaged 2.00 ms faster across these three local request pairs.

### Reminder processing and Postman evidence

A successful booking emits `appointment-booked`. The registered listener logs a start line, waits two seconds to simulate an SMS, and logs a done line. The API returns `201 Created` while the reminder is waiting.

1. Start a fresh local backend with `npm start` from `backend`. In Postman, send `GET http://localhost:5000/api/v1/doctors`. Open the response **Headers** tab and capture `200 OK`, the response time, and `X-Cache: MISS`.
2. Send the same GET again within 60 seconds. Capture the response headers with `X-Cache: HIT`. To demonstrate invalidation, sign in as a doctor, send an authenticated `PATCH /api/v1/doctors/:id`, then repeat the GET. The response should show `MISS` and the new availability. Toggle the same doctor back to restore the original value.
3. In Postman, sign in as the seeded patient using `POST /api/v1/auth/login`. Copy `data.token` into **Authorization → Bearer Token** on a `POST /api/v1/appointments` request. Send JSON with an available `doctorId`, a future `date` in `YYYY-MM-DD`, a free `timeSlot` such as `09:00`, and `visitType` set to `video` or `in-person`.
4. Check for `201 Created` in Postman. After the reminder finishes, capture the **backend terminal** with the matching `[REMINDER] start`, `[POST] [/api/v1/appointments] [201]`, and `[REMINDER] done` lines visible in that order. Keep passwords and tokens out of the screenshots.

### Scaling to three backend instances

- Behind a load balancer, three local caches can disagree after an update. A shared Redis cache gives every instance the same doctor list and invalidation.
- In-process EventEmitter reminders can be lost on restart. A durable RabbitMQ queue and worker allow retries, with idempotency to avoid duplicate reminders.
- Two instances can read the same slot as free. The existing MongoDB partial unique index allows just one active booking for that slot.
- Keep API instances stateless so any instance can handle a request using shared database, cache, and queue services with the same JWT signing configuration.
