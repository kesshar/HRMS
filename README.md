# 🌟 ZENITH HR – Enterprise Multi-Tenant HRMS & Workforce Intelligence Platform

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express-4.18-lightgrey.svg)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-19-blue.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-purple.svg)](https://vite.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen.svg)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-black.svg)](https://socket.io/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-4-38B2AC.svg)](https://tailwindcss.com/)

---

## 📌 Executive Summary

**Zenith HR** is a robust, full-stack, multi-tenant Human Resource Management System (HRMS) built to modernize organizational workflows. It eliminates fragmented spreadsheets and disjointed tools by consolidating employee lifecycle operations, real-time collaboration, GPS-verified attendance, automated leave-linked payroll computation, gamified performance analytics, and confidential workplace ethics reporting into a single high-performance web platform.

Engineered with a **MERN** architecture (MongoDB, Express, React, Node.js), Zenith HR enforces strict multi-tenant isolation, granular Role-Based Access Control (RBAC), and persistent real-time bi-directional messaging via Socket.IO.

---

## 🚀 Key Modules & Functional Capabilities

### 🏢 1. Multi-Tenant Organization & Workspace Management
- **Autonomous Tenant Isolation**: Independent workspace and employee directory per organization.
- **Organization Onboarding**: Self-service registration with automated company entity setup and master administrative ownership.
- **Enterprise Settings**: Company-wide metadata customization and configuration controls.

### 🔐 2. Authentication & Role-Based Access Control (RBAC)
- **Granular Role Architecture**: Clear separation of privileges between **Administrators / HR Managers** and **Employees**.
- **Stateless Authentication**: High-security JSON Web Token (JWT) architecture with Bearer token authorization.
- **Password Security**: Cryptographically salted and hashed passwords using `bcryptjs` (10 salt rounds).
- **Client-Side Guards**: Route-level protected guards preventing unauthorized URL traversal or privilege escalation.

### 👥 3. Comprehensive Employee Records & Directory
- **Employee Lifecycle Directory**: Centralized management for onboarding, editing, profile updates, and status toggles (Active / Inactive).
- **Departmental Hierarchy & Skills**: Categorization by departmental units, designations, and technical/operational skill sets.
- **Profile Hub & Avatars**: Personalized employee profiles with profile image uploads via Multer and secure static media delivery.

### 📋 4. Task Management & Workflows
- **Delegation & Deadlines**: Administrators assign tasks with targeted completion windows, priority designations, and descriptions.
- **Employee Task Workspace**: Dedicated view for individual employees to monitor assigned workloads and transition task states (`Assigned` ➔ `In Progress` ➔ `Completed`).
- **Productivity Auditing**: Timestamped completion records feeding directly into individual productivity evaluations.

### 🤝 5. Group Projects & Collaborative Proof Verification
- **Cross-Functional Team Formation**: HR/Admin project setup assigning custom teams and designated Group Leaders.
- **Collaborative Milestones**: Group-level task distribution and milestone tracking.
- **Accountability & Proof Verification**: Team Leaders submit tangible proof of completion (URLs, text documentation, or evidence).
- **HR Review Loop**: Administrators inspect submitted deliverables, approving tasks or returning them for refinement with constructive HR feedback.

### 📍 6. Geolocation & Synchronized Attendance Engine
- **Time-Synchronized Window Verification**: HR initiates a synchronized daily attendance countdown (e.g. 60-second window), eliminating remote proxy attendance and buddy punching.
- **GPS Coordinates Logging**: Browser Geolocation API captures real-time latitude, longitude, and physical device/IP telemetry at check-in and check-out.
- **Administrative Overrides**: Manual attendance regularization with supervisor notes and approval auditing for off-site or field duties.
- **Attendance History & Insights**: Comprehensive daily, weekly, and monthly attendance rosters with status breakdowns (Present, Late, Half-Day, Absent).

### 🏖️ 7. Leave Management System (LMS)
- **Master Leave Policy Engine**: Configurable organizational policies defining standard allotments for Casual Leave (CL), Sick Leave (SL), and Privilege Leave (PL).
- **Automated Balance Backfills**: Global leave policy revisions automatically re-baseline and synchronize employee balances.
- **Leave Application Workflow**: Seamless leave filing with date range calculation, reason documentation, and leave type selection (including Leave Without Pay / LWP).
- **Two-Way Approval Lifecycle**: HR review portal to approve or reject requests with administrative remarks, automatically adjusting employee balance quotas.

### 💵 8. Automated Payroll & Payslip Generation
- **Custom Salary Structures**: Employee-specific salary configuration (Basic, HRA, Special Allowances, Tax percentage, and Provident Fund deductions).
- **Attendance-Linked Calculations**: Automated computation engine that integrates live attendance and approved Leave Without Pay (LWP) days to calculate exact deductions.
- **Formulaic Precision**:
  $$\text{Gross Salary} = \text{Basic} + \text{HRA} + \text{Allowances}$$
  $$\text{Per-Day Rate} = \frac{\text{Gross Salary}}{\text{Configured Working Days}}$$
  $$\text{LWP Deduction} = \text{Per-Day Rate} \times \text{Approved LWP Days}$$
  $$\text{Total Deductions} = \text{Tax} + \text{PF} + \text{LWP Deduction}$$
  $$\text{Net Pay} = \max(0, \text{Gross Salary} - \text{Total Deductions})$$
- **Payslip Lifecycle & Export**: Payroll batch generation, status transitions (`Pending` ➔ `Paid`), and client-side high-resolution PDF payslip generation and download via `html2pdf.js`.

### 🏆 9. Gamified Performance Leaderboard
- **Dual-Metric Scoring**: Aggregates verified attendance reliability (attendance streaks, on-time arrivals) and task completion velocities (on-time submissions vs. overdue penalties).
- **Achievement Badging**: Automated badges awarded for excellence, including *Perfect Attendance*, *Task Master*, and *Early Bird*.
- **Temporal Filtering**: Real-time rank calculation filterable by Daily, Weekly, Monthly, Quarterly, and Yearly intervals.
- **Recognition & Rewards**: Direct award assignment by HR to celebrate organizational top performers.

### 💬 10. Real-Time Team Communication
- **Persistent Socket Channels**: Socket.IO bi-directional communication protocol supporting real-time workspace collaboration.
- **Channel Variety**: Direct 1-on-1 team member chats, departmental group chats, and dedicated HR support/broadcast desks.
- **Live UX Feedback**: Real-time message reception, typing indicators, and message history persistence.

### 🛡️ 11. Whistleblower & Incident Ethics Reporting
- **Confidential Grievance Portal**: Secure incident reporting mechanism for workplace harassment, misconduct, or ethical violations.
- **Optional Anonymity**: Employees can file reports anonymously to guarantee protection against workplace retaliation.
- **Evidence Management**: Supports attachment of supporting documentation and screenshots categorized by severity tiers (Low, Medium, High, Critical).
- **Investigation Lifecycle**: Private HR portal for reviewing claims, changing investigation statuses, and documenting formal resolutions.

### 📊 12. Dashboard & Algorithmic Productivity Analytics
- **Executive Overview**: High-level KPIs displaying active workforce headcounts, open task progress, and department staffing distributions.
- **Algorithmic Productivity Scoring**: Rule-based analytical engine scoring employee productivity based on completion rates, on-time delivery ratios, and overdue task penalties.

---

## 🛠 Technology Stack

| Layer | Technologies | Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 19, Vite 7** | Lightning-fast development HMR, modern concurrent rendering, minimal bundle overhead for SaaS applications. |
| **Routing & Navigation** | **React Router DOM 7** | Declarative nested routing, client-side route guards, dynamic route matching. |
| **Styling & UI** | **Tailwind CSS 4** | Zero-runtime CSS bloat, responsive utility styling, cohesive design tokens. |
| **Backend Runtime** | **Node.js, Express.js** | Asynchronous, non-blocking I/O event loop, ideal for concurrent API queries and real-time socket connections. |
| **Database & ODM** | **MongoDB, Mongoose 9** | Flexible schema evolution, aggregation pipeline for real-time reporting, document-native storage. |
| **Real-Time Layer** | **Socket.IO 4.8** | Low-latency bi-directional WebSocket protocol with room segregation and automatic fallback. |
| **Authentication** | **JWT, bcryptjs** | Stateless token verification, cryptographically salted password hashing. |
| **File Handling** | **Multer** | Multipart form handling for profile avatars and report evidence attachments. |
| **Document Generation**| **html2pdf.js** | Client-side DOM canvas conversion to printable, downloadable PDF payslips. |

---

## 🏛 System Architecture

```mermaid
flowchart TD
    subgraph Client["Frontend (React 19 + Vite + Tailwind CSS)"]
        UI_Admin["Admin / HR Dashboard"]
        UI_Emp["Employee Portal"]
        Auth_Guard["Client-Side Protected Route Guard"]
        Socket_Client["Socket.IO Client"]
    end

    subgraph Gateway["API & Communication Gateway"]
        CORS["CORS & Body Parser (50MB limit)"]
        Static["Static File Server (/uploads)"]
        Auth_MW["JWT Multi-Tenant Auth Middleware"]
        Socket_Server["Socket.IO Signaling & Chat Engine"]
    end

    subgraph Controllers["Backend Controllers (Express.js)"]
        C_Auth["Auth & Org Controller"]
        C_Emp["Employee Directory Controller"]
        C_Task["Task & Group Project Controller"]
        C_Att["Geolocation & Timer Attendance"]
        C_Leave["Leave Management (LMS)"]
        C_Pay["Payroll Calculation Engine"]
        C_Lead["Gamified Leaderboard Controller"]
        C_Rep["Incident & Whistleblower Reports"]
        C_AI["Productivity Scoring Engine"]
    end

    subgraph Storage["Persistence Layer (MongoDB)"]
        DB[(MongoDB Database)]
    end

    UI_Admin --> Auth_Guard
    UI_Emp --> Auth_Guard
    Auth_Guard --> CORS
    CORS --> Auth_MW
    Auth_MW --> Controllers
    Socket_Client <--> Socket_Server
    Controllers --> DB
    Static --> UI_Admin
    Static --> UI_Emp
```

---

## 📂 Project Structure

```text
HRMS/
├── Backend/
│   ├── config/              # Database connection (Mongoose/MongoDB)
│   ├── controllers/         # Business logic handlers for all modules
│   │   ├── aiController.js
│   │   ├── attendanceController.js
│   │   ├── authController.js
│   │   ├── chatController.js
│   │   ├── dashboardController.js
│   │   ├── employeeAuthController.js
│   │   ├── employeeController.js
│   │   ├── groupController.js
│   │   ├── leaderboardController.js
│   │   ├── leaveController.js
│   │   ├── orgController.js
│   │   ├── payrollController.js
│   │   ├── performanceController.js
│   │   ├── reportController.js
│   │   └── taskController.js
│   ├── middleware/          # JWT verification, Role guards (adminOnly, employeeOnly)
│   │   ├── authMiddleware.js
│   │   └── errorMiddleWare.js
│   ├── models/              # Mongoose data schemas (20+ domain models)
│   ├── routes/              # Express REST API route definitions
│   ├── uploads/             # Static file storage for profile avatars & attachments
│   ├── utils/               # Algorithmic productivity formulas and file utilities
│   ├── server.js            # Express application bootstrap & Socket.IO initialization
│   └── package.json
│
├── frontend/
│   ├── public/              # Public web assets
│   ├── src/
│   │   ├── assets/          # SVG vectors and visual branding
│   │   ├── components/      # Reusable UI components (Sidebar, Navbar, Layout, Route Guards)
│   │   ├── pages/           # Admin and Employee module views
│   │   │   ├── Dashboard.jsx
│   │   │   ├── EmployeeDashboard.jsx
│   │   │   ├── Employees.jsx
│   │   │   ├── Tasks.jsx
│   │   │   ├── TeamProgress.jsx
│   │   │   ├── Attendance.jsx
│   │   │   ├── QRAttendance.jsx
│   │   │   ├── AdminLeaves.jsx
│   │   │   ├── EmployeeLeaves.jsx
│   │   │   ├── AdminPayroll.jsx
│   │   │   ├── EmployeePayroll.jsx
│   │   │   ├── Leaderboard.jsx
│   │   │   ├── Chat.jsx
│   │   │   ├── Reports.jsx
│   │   │   └── RegisterOrganization.jsx
│   │   ├── services/        # Axios API instances & request interceptors
│   │   ├── App.jsx          # Route hierarchy and role-based redirects
│   │   └── main.jsx         # React application entrypoint
│   ├── vite.config.js       # Vite configuration with Tailwind CSS integration
│   └── package.json
│
└── README.md                # Project documentation
```

---

## ⚡ Getting Started (Local Development)

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **yarn**
- **MongoDB**: Local MongoDB instance or MongoDB Atlas cluster URI

---

### 1. Backend Setup

```bash
# Navigate to Backend folder
cd Backend

# Install dependencies
npm install

# Create environment configuration file (.env)
# Populate with your connection strings:
# PORT=5001
# MONGO_URI=your_mongodb_connection_string
# JWT_SECRET=your_secure_jwt_secret

# Start in development mode (hot reloading via nodemon)
npm run dev

# Or start in production mode
npm start
```
The backend server will run on `http://localhost:5001` (or your configured `PORT`).

---

### 2. Frontend Setup

```bash
# Open a new terminal and navigate to frontend folder
cd frontend

# Install dependencies
npm install

# (Optional) Create .env file for custom backend endpoint:
# VITE_API_URL=http://localhost:5001/api

# Launch the Vite development server
npm run dev
```
The frontend application will be accessible at `http://localhost:5173`.

---

## 📡 API Endpoint Overview

| Module | Method | Endpoint | Access Level | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Register new organization & admin |
| **Auth** | `POST` | `/api/auth/login-admin` | Public | Authenticate organization admin |
| **Auth** | `POST` | `/api/auth/login-employee` | Public | Authenticate employee |
| **Auth** | `GET` | `/api/auth/profile` | Authenticated | Retrieve current user profile |
| **Employees** | `GET` | `/api/employees` | Admin / HR | List all organization employees |
| **Employees** | `POST` | `/api/employees` | Admin / HR | Onboard new employee |
| **Employees** | `PUT` | `/api/employees/:id` | Admin / HR | Update employee details |
| **Tasks** | `GET` | `/api/tasks` | Admin / HR | Fetch all organization tasks |
| **Tasks** | `GET` | `/api/tasks/my-tasks` | Employee | Fetch tasks assigned to employee |
| **Tasks** | `PUT` | `/api/tasks/:id/status` | Authenticated | Transition task status |
| **Groups** | `GET` | `/api/groups` | Authenticated | Fetch project groups |
| **Groups** | `POST` | `/api/groups/task/status/:taskId` | Group Leader | Submit task proof of work |
| **Groups** | `POST` | `/api/groups/task/review/:taskId` | Admin / HR | Approve or reject submitted proof |
| **Attendance** | `POST` | `/api/attendance/timer/start` | Admin / HR | Start synchronized 60-second timer |
| **Attendance** | `POST` | `/api/attendance/check-in` | Employee | GPS coordinate check-in |
| **Attendance** | `POST` | `/api/attendance/check-out` | Employee | GPS coordinate check-out |
| **Leaves** | `GET` | `/api/leaves/policy` | Authenticated | Fetch organization leave policy |
| **Leaves** | `POST` | `/api/leaves/apply` | Employee | Submit leave request |
| **Leaves** | `PUT` | `/api/leaves/:id/status` | Admin / HR | Approve / reject leave request |
| **Payroll** | `POST` | `/api/payroll/generate` | Admin / HR | Batch-calculate monthly payroll |
| **Payroll** | `GET` | `/api/payroll/my-payrolls` | Employee | Retrieve employee payslips |
| **Leaderboard** | `GET` | `/api/performance/leaderboard` | Authenticated | Fetch ranked leaderboard |
| **Chat** | `POST` | `/api/chat` | Authenticated | Retrieve or initiate 1-on-1 / group chat |
| **Reports** | `POST` | `/api/reports` | Employee | File confidential workplace report |
| **Reports** | `GET` | `/api/reports` | Admin / HR | Review submitted workplace reports |

---

## 🔒 Security & Data Integrity Highlights

1. **Strict Multi-Tenant Scoping**: All database queries enforce filtering by `organizationId` decoded securely from verified JWT tokens, preventing cross-tenant data leakage.
2. **Stateless Authorization**: Eliminates server-side session serialization bottlenecks, enabling horizontal scaling without sticky sessions.
3. **Anti-Tampering Location Checks**: Attendance coordinates are coupled with server-side time-window enforcement, preventing replay and proxy exploits.
4. **Whistleblower Privacy Safeguards**: Confidential reports can fully omit `reportedBy` user identities at the query level while maintaining legitimate organization binding for internal review.
5. **Defensive Body Limits & Error Handlers**: Explicit body limits and centralized Express error-handling middleware prevent uncaught promise rejections from crashing the process.

---

## 📄 License
This project is proprietary software developed for modern enterprise workforce management.
All rights reserved.
