# Durozen Workpulse

**Work Smart... Grow Together...**

Durozen Workpulse (`com.durozen.workpulse`) is a multi-tenant SaaS Workforce, Attendance, Task, and Operations Management platform built with **Spring Boot**, **React (Vite)**, and **MySQL**. It supports tenant isolation, hierarchical role-based access control (RBAC), shift and attendance tracking, live work sessions, leave approvals, project and task workflows with file attachments, notifications, SaaS subscription billing with GST invoicing, and platform audit logging.

---

## Architecture Overview

```text
WORKPULSE/
├── src/
│   └── main/
│       ├── java/com/durozen/workpulse/   # Spring Boot REST API, Security, JPA, Schedulers
│       └── resources/
│           ├── application.properties        # Local development profile
│           └── application-prod.properties   # Production environment-driven profile
├── workpulse-frontend/
│   ├── src/
│   │   ├── api/            # Axios client (withCredentials + X-XSRF-TOKEN interceptor)
│   │   ├── components/     # DashboardLayout & ProtectedRoute
│   │   ├── context/        # AuthContext (session & role state)
│   │   └── pages/          # Dashboard, Employees, Attendance, Tasks, Billing, Audit, SuperAdmin
│   ├── .env.development    # Local Vite API base URL
│   └── .env.production     # Production Vite API base URL
├── uploads/                # Local file attachment storage directory
└── pom.xml                 # Maven build configuration