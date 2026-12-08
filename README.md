# MediCore – Full-Stack Hospital Management System

**MediCore** is a centralized, role-based Hospital Management System built with **Spring Boot 3, Spring Security (JWT), JPA/Hibernate, MySQL 8**, and **React 18**. It connects **Administrators, Doctors, Patients, and Receptionists** through dedicated clinical and operational dashboards with strict server-side authorization, concurrency-safe appointment scheduling, medical record management, prescriptions, and itemized billing.

---

## 1. Key Features

- **Authentication & Role-Based Security**
  - JWT access + refresh token authentication (`ACCESS` and `REFRESH` token type separation)
  - Server-side refresh token persistence, rotation, and revocation on logout (`POST /api/auth/logout`)
  - BCrypt password hashing and account enable/disable enforcement
  - Public registration restricted strictly to `PATIENT` accounts; staff (`ADMIN`, `RECEPTIONIST`, `DOCTOR`) are provisioned by administrators
  - Fine-grained IDOR protection across appointments, medical records, prescriptions, and billing
- **Role-Specific Dashboards**
  - **Admin:** Hospital KPIs (patients, doctors, receptionists, departments, appointments by status, collected & pending revenue), user/staff account management, department management, doctor management
  - **Doctor:** Today's & upcoming schedule, assigned patient count, appointment status updates (`CONFIRMED`, `COMPLETED`, `CANCELLED`), medical record authoring/editing, prescription issuing, profile & availability management
  - **Patient:** Browse doctors & departments, book/reschedule/cancel own appointments, view upcoming & past visits, access own medical records, prescriptions, and invoices
  - **Receptionist:** Register new patients, manage patient profiles, schedule appointments, check-in/confirm appointments, generate itemized invoices, and record partial/full payments
- **Concurrency-Safe Appointment Scheduling**
  - Pessimistic write lock (`LockModeType.PESSIMISTIC_WRITE`) on the doctor record during booking and rescheduling to prevent race conditions under concurrent requests
  - Overlap window detection across `PENDING` and `CONFIRMED` appointments
  - Full lifecycle: `PENDING` → `CONFIRMED` → `COMPLETED` (or `CANCELLED`)
- **Medical Records, Prescriptions & Billing**
  - Patient-specific clinical notes (symptoms, diagnosis, treatment notes) linked to authoring doctor and optional appointment
  - Multi-line prescriptions (`Medicine` items with dosage, frequency, duration, instructions)
  - Itemized billing (`BillItem`) with derived totals and partial/full payment tracking (`Payment`)
- **Search, Filtering & Pagination**
  - Server-side pagination (`PageResponse<T>`), search, and status/role/department filtering across patients, doctors, appointments, bills, and users

---

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java 17+, Spring Boot 3.3.4, Spring Web, Spring Data JPA / Hibernate, Spring Security, Bean Validation, JJWT 0.12.6, Lombok |
| **Database** | MySQL 8.0 (production / Docker), H2 in-memory (automated tests) |
| **Frontend** | React 18, React Router 6, Axios (with automatic refresh-token retry interceptor), responsive CSS |
| **Testing** | JUnit 5, Mockito, Spring Boot Test (`MockMvc`) |
| **Deployment** | Docker, multi-stage Dockerfiles, Nginx (SPA routing), Docker Compose |

---

## 3. System Architecture

```text
React SPA (port 3000 / Nginx)
       │  Axios + Bearer JWT + Refresh Interceptor
       ▼
Spring Boot REST API (port 8080)
  ├─ SecurityFilterChain + JwtAuthenticationFilter + @PreAuthorize
  ├─ Controller Layer  (thin HTTP/DTO translation + @Valid)
  ├─ Service Layer     (business rules, transactions, ownership checks)
  ├─ Mapper Layer      (Entity ⇄ DTO)
  └─ Repository Layer  (Spring Data JPA + Pessimistic Locking)
       │
       ▼
MySQL 8.0 (port 3306)
```

---

## 4. Database Overview

All entities extend `BaseEntity` (`id`, `created_at`, `updated_at`) with JPA auditing and indexes on high-traffic foreign keys and query columns:

- **`users`** — Shared authentication identity (`email` unique, BCrypt `password`, `role`, `enabled`)
- **`departments`** — Clinical departments (`name` unique, `description`, `active`)
- **`doctors`** — 1:1 with `users`, N:1 with `departments` (`specialization`, `qualification`, `years_of_experience`, `consultation_fee`, `availability`, `active`)
- **`patients`** — 1:1 with `users` (`date_of_birth`, `gender`, `address`, `blood_group`, `emergency_contact_name`, `emergency_contact_phone`, `allergies`, `active`)
- **`appointments`** — N:1 with `patients` and `doctors`, indexed on `(doctor_id, appointment_date_time)`, `patient_id`, `status`
- **`medical_records`** — N:1 with `patients` and `doctors`, optional 1:1 with `appointments`
- **`prescriptions` & `medicines`** — N:1 with `patients` and `doctors`, optional 1:1 with `medical_records`, 1:N `medicines`
- **`bills`, `bill_items`, `payments`** — N:1 with `patients`, optional 1:1 with `appointments`, 1:N `bill_items`, 1:N `payments`
- **`refresh_tokens`** — Server-side persisted refresh tokens for rotation and logout revocation

---

## 5. REST API Reference

All responses follow `{ "success": true, "message": "...", "data": ... }`.

| Group | Endpoints |
|---|---|
| **Auth** | `POST /api/auth/register` (Patient), `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout` |
| **Users (Admin)** | `GET /api/users`, `POST /api/users`, `PATCH /api/users/{id}/status` |
| **Departments** | `GET /api/departments`, `GET /api/departments/{id}`, `POST /api/departments`, `PUT /api/departments/{id}`, `PATCH /api/departments/{id}/status` |
| **Patients** | `POST /api/patients`, `GET /api/patients`, `GET /api/patients/paged`, `GET /api/patients/me`, `GET /api/patients/{id}`, `PUT /api/patients/{id}`, `DELETE /api/patients/{id}` |
| **Doctors** | `POST /api/doctors`, `GET /api/doctors`, `GET /api/doctors/paged`, `GET /api/doctors/me`, `GET /api/doctors/{id}`, `PUT /api/doctors/{id}`, `DELETE /api/doctors/{id}` |
| **Appointments** | `POST /api/appointments`, `GET /api/appointments`, `GET /api/appointments/paged`, `GET /api/appointments/{id}`, `GET /api/appointments/patient/{patientId}`, `GET /api/appointments/doctor/{doctorId}`, `PUT /api/appointments/{id}/reschedule`, `PUT /api/appointments/{id}/status`, `DELETE /api/appointments/{id}` |
| **Medical Records** | `POST /api/medical-records`, `PUT /api/medical-records/{id}`, `GET /api/medical-records/{patientId}`, `GET /api/medical-records/doctor/{doctorId}` |
| **Prescriptions** | `POST /api/prescriptions`, `GET /api/prescriptions/{patientId}`, `GET /api/prescriptions/doctor/{doctorId}` |
| **Billing** | `POST /api/bills`, `POST /api/bills/{billId}/payments`, `GET /api/bills`, `GET /api/bills/paged`, `GET /api/bills/detail/{id}`, `GET /api/bills/{patientId}` |
| **Dashboards** | `GET /api/dashboard/admin`, `GET /api/dashboard/doctor`, `GET /api/dashboard/patient`, `GET /api/dashboard/receptionist` |

---

## 6. Local Setup & Running

### Prerequisites
- Java 17+
- Maven 3.9+
- Node.js 18+
- MySQL 8.0 (or Docker Desktop)

### Option A: Run with Docker Compose
```bash
cp .env.example .env
# Edit .env with strong DB_PASSWORD and JWT_SECRET values
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`

### Option B: Run Locally (Backend + Frontend)
1. **Backend:**
   ```bash
   cd backend
   cp .env.example .env   # configure DB_PASSWORD and JWT_SECRET
   mvn spring-boot:run
   ```
2. **Frontend:**
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm start
   ```

### Seeded Bootstrap Accounts
- **Admin:** `admin@hms.local` / `Admin@123`
- **Doctor:** `doctor@hms.local` / `Doctor@123`
- **Patient:** Self-register at `/register` or via Staff → Register Patient
- **Receptionist:** Created by Admin under **Staff & Users** (`/users`)

*(Change seeded credentials immediately in any production deployment.)*

---

## 7. Testing

```bash
cd backend
mvn test
```
Runs unit and integration tests using H2 in-memory storage (`application-test.yml`), covering:
- Appointment overlap detection, concurrency locking, and role/ownership guards (`AppointmentServiceImplTest`)
- Billing line-item summation, partial/full payment transitions, and patient access control (`BillingServiceImplTest`)
- Public registration role restriction, JWT token-type separation, refresh token revocation on logout, and RBAC (`AuthAndSecurityIntegrationTest`)

Frontend production build verification:
```bash
cd frontend
npm run build
```

---

## 8. Screenshots

*Add screenshots of the MediCore Admin, Doctor, Patient, and Receptionist dashboards here.*

---

## 9. Future Improvements

- Structured recurring doctor availability slots & real-time slot picker
- Email/SMS appointment reminders and notifications
- Lab report & diagnostic file attachments on medical records
- Pharmacy inventory management linked to prescriptions
- Audit trail viewer for clinical record access
