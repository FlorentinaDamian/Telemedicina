# Telemedicina

A full-stack telemedicine platform for managing online medical consultations, appointments, subscriptions, and prescriptions. Patients can describe symptoms and receive an AI-assisted triage that generates a personalized medical form, evaluates their condition, and either auto-prescribes medication or schedules a consultation with a doctor.

---

## Features

- **Authentication & Role Management** — JWT-based login/register for four roles: `PACIENT`, `TUTORE`, `DOCTOR`, `ADMIN`; role-based route guards on both frontend and backend
- **Patient Profiles** — personal data, chronic conditions, subscription status, and medical history; support for minors managed by a legal guardian (`TUTORE`)
- **Symptom Triage & Medical Forms** — patients describe up to 3 symptoms; an Oracle PL/SQL package (`PKG_FISA_GENERATOR`) detects the appropriate template, generates a dynamic questionnaire, evaluates responses, and determines complexity level (1–3) or redirects to emergency
- **Online Consultations** — doctors review triage results, confirm diagnoses, issue decisions, and finalize consultations; full consultation history per patient and per doctor
- **Appointments** — scheduling system tied to each doctor's weekly timetable (`PROGRAM_DOCTOR`), with shift support (day/night)
- **Prescriptions & Referrals** — doctors issue digital prescriptions with medication details; referrals to specialists are tracked with status
- **Subscriptions & Payments** — monthly/annual subscription plans; payment records with status (successful, failed, refunded); access control based on active subscription
- **Automated Email Alerts** — daily scheduled job (`@Scheduled`) that sends expiration warning emails to patients whose subscriptions are about to expire
- **Admin Dashboard** — statistics and full platform oversight
- **Database Logic** — PL/SQL packages for fisa generation, scheduling, and prescription/subscription management; triggers for automatic age calculation, subscription status update, and patient history logging

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 17, Spring Boot 3.2 |
| **Database** | Oracle Database XE (19c+) |
| **Frontend** | Angular 17 |
| **Authentication** | JWT (JJWT library) + Spring Security |
| **Email** | Spring Mail (Gmail SMTP) |
| **Database Logic** | PL/SQL packages, triggers, views |
| **Build** | Maven |

---

## Project Structure

```
telemedicina/
├── backend/
│   └── src/main/java/com/telemedicina/
│       ├── controller/        # REST controllers (Auth, Doctor, Pacient, Consultatie, Admin…)
│       ├── service/           # Business logic (FisaService, AbonamentService, AlertaService…)
│       ├── repository/        # Data access via JdbcTemplate
│       ├── dto/               # Request/response DTOs
│       ├── security/          # JwtUtil, JwtFilter, CustomUserDetailsService
│       └── config/            # SecurityConfig, CORS
├── frontend/
│   └── src/app/
│       ├── modules/
│       │   ├── auth/          # Login, Register
│       │   ├── pacient/       # Dashboard, consultatie, programari, retete, trimiteri, abonament, plati
│       │   ├── doctor/        # Agenda, consultatii, program, retete, trimiteri
│       │   └── admin/         # Dashboard, statistics
│       └── core/
│           ├── guards/        # AuthGuard, RoleGuard
│           ├── interceptors/  # JWT interceptor (auto-attaches Bearer token)
│           ├── services/      # AuthService, ApiService
│           └── models/        # TypeScript interfaces
└── db/
    ├── init/                  # DDL schema + seed data
    ├── packages/              # PL/SQL packages (fisa generator, scheduler, abonament/reteta)
    ├── triggers/              # Triggers (age calc, subscription status, history logging)
    └── views/                 # Views and scheduled jobs
```

---

## Architecture & Design Principles

### Layered Architecture (Backend)

The Spring Boot backend follows a strict three-layer separation:

- **Controllers** — handle HTTP requests, validate input, return JSON responses
- **Services** — contain all business logic; controllers never access the database directly
- **Repositories** — data access only, using `JdbcTemplate` with Oracle SQL/PL/SQL calls

### SOLID Principles

| Principle | How it's applied |
|---|---|
| **Single Responsibility** | Each service handles one domain: `FisaService` for medical forms, `AbonamentService` for subscriptions, `AlertaService` for email alerts |
| **Open/Closed** | PL/SQL packages (`PKG_FISA_GENERATOR`, `PKG_SCHEDULER`) encapsulate extensible logic without modifying the Java layer |
| **Dependency Inversion** | Services are injected via `@Autowired`; controllers depend on service interfaces, not concrete implementations |

### Design Patterns

- **DTO Pattern** — dedicated request/response objects (`LoginRequest`, `FisaGenerataResponse`, `RetetaDTO`) decouple the API contract from the database model
- **Filter Chain (Middleware)** — `JwtFilter` intercepts every request, validates the token, and populates the security context before the controller is reached
- **Guard Pattern (Frontend)** — `AuthGuard` and `RoleGuard` protect Angular routes; role data comes from the decoded JWT
- **Interceptor Pattern (Frontend)** — `JwtInterceptor` automatically attaches the `Authorization: Bearer` header to every outgoing HTTP request
- **Lazy Loading** — Angular modules for `pacient`, `doctor`, and `admin` are loaded on demand, reducing initial bundle size
- **Scheduled Jobs** — `AlertaService` uses Spring's `@Scheduled(cron = "0 0 8 * * *")` to send daily subscription expiry alerts

### REST API Design

- Resources identified by nouns: `/consultatie`, `/programare`, `/reteta`, `/abonament`
- HTTP verbs map to actions: `GET` (read), `POST` (create), `PUT` (update), `DELETE` (remove)
- Stateless authentication via JWT Bearer tokens
- Role-based access enforced at the Spring Security level with method-level checks

### Database Design

- **Triggers** — automatic age and minor-status calculation on `PACIENT`, subscription status updates on `ABONAMENT`, patient history logging on consultation finalization
- **PL/SQL Packages** — `PKG_FISA_GENERATOR` (symptom-to-template detection, dynamic form generation, response evaluation), `PKG_SCHEDULER` (appointment scheduling logic), `PKG_ABONAMENT_RETETA` (subscription and prescription processing)
- **Views** — reporting views for scheduled jobs and admin statistics

---

## Database Schema (overview)

- **UTILIZATOR** — accounts with roles (`PACIENT`, `TUTORE`, `DOCTOR`, `ADMIN`)
- **PACIENT / TUTORE** — patient profiles; minors are linked to a legal guardian
- **AFECTIUNE_CRONICA** — chronic conditions per patient (diabetes, hypertension, allergies, etc.)
- **ABONAMENT / PLATA** — subscription plans and payment records
- **DOCTOR / PROGRAM_DOCTOR** — doctor profiles and weekly availability schedules
- **CONSULTATIE_REQUEST / FISA_MEDICALA** — triage requests and dynamically generated medical forms
- **CONSULTATIE_ONLINE** — completed online consultations with diagnosis and decisions
- **PROGRAMARE** — scheduled appointments linking patients and doctors
- **RETETA / MEDICAMENT_RETETA** — digital prescriptions and their medication lines
- **TRIMITERE** — specialist referrals with status tracking
- **ISTORIC_PACIENT** — full medical history log, auto-populated by triggers

---

## Environment Configuration

Configure `backend/src/main/resources/application.yml`:

| Property | Description |
|---|---|
| `spring.datasource.url` | Oracle JDBC connection string |
| `spring.datasource.username` | Database user |
| `spring.datasource.password` | Database password |
| `spring.mail.username` | Gmail address for sending alerts |
| `spring.mail.password` | Gmail app password |
| `app.jwt.secret` | JWT signing secret (min. 256-bit) |
| `app.jwt.expiration-ms` | Token lifetime in milliseconds |
| `app.cors.allowed-origins` | Frontend URL (default: `http://localhost:4200`) |

---

## License

This project was developed as a university software engineering course project.
