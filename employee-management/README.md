# Emp-Management Sys - Enterprise Employee Management System

A full-stack enterprise Spring Boot application with a modern single-page web UI for managing employees, departments, job roles, attendance, and leave requests. Fully secured with JWT authentication and Role-Based Access Control (RBAC).

---

## 🌟 Key Features

1. **Modern Single-Page Application (UI)**:
   - Modern, responsive dashboard with KPI metrics, department distribution bars, and quick actions.
   - **Quick Demo Login Buttons**: 1-click login for Admin (`admin` / `admin123`) or Employee (`employee` / `employee123`).
   - **Live Attendance Clock Widget**: Real-time ticking clock with Check-in / Check-out status and action buttons.
   - **Employee Management**: Search by name/email, department filter, status badge, pagination, and modals for View, Add, Edit, and Delete.
   - **Department Management**: List with employee count, Add, Edit, and Delete modals (Admin only).
   - **Job Role Management**: List with employee count, Add, Edit, and Delete modals (Admin only).
   - **Attendance Hub**: Live check-in/out for employees, personal history log, and company-wide attendance monitor with date filtering for Admins.
   - **Leave Management**: Apply for leave modal, personal leave tracking, and 1-click Approve / Reject workflow for Admins.
   - **User Profile**: Account details, role tag, and linked personnel record.
   - **Toast Notifications**: Floating feedback for successful operations and error handling.

2. **JWT Authentication & RBAC**:
   - Stateless JWT authentication (`Authorization: Bearer <token>`).
   - Role-Based Access Control enforcing strict separation between `ADMIN` and `EMPLOYEE`.
   - Custom JSON 401 Unauthorized and 403 Forbidden entry points.
   - Employee data isolation: Employees can only view and modify their own attendance and leave records.

3. **Data Initializer (Automatic Seeding)**:
   - Automatically populates default departments, job roles, admin user, sample employee, sample attendance, and sample leave requests on first startup.

---

## 🛠️ Tech Stack

- **Backend**: Java 17/21, Spring Boot 3.3.4, Spring Security, Spring Data JPA, Hibernate, JJWT 0.12.6, Lombok
- **Frontend**: Modern SPA (HTML5, Modern CSS Design System, Responsive Flex/Grid, Vanilla JS with reactive state, modals, and hash router)
- **Database**: MySQL 8+
- **Documentation**: springdoc-openapi / Swagger UI

---

## 🚀 Getting Started

### 1. Database Configuration
Ensure MySQL 8 is running locally. The database `employee_management_db` will be auto-created if it does not exist.
Configure credentials in `src/main/resources/application.properties` if needed:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/employee_management_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=Esai@1001
```

### 2. Build & Run
```bash
# Compile and build JAR
mvn clean package -DskipTests

# Run JAR
java -jar target/employee-management.jar
```
Or run directly via Maven:
```bash
mvn spring-boot:run
```

### 3. Accessing the Application
- **Web UI**: Open your browser at [http://localhost:8080](http://localhost:8080)
- **Swagger / OpenAPI Documentation**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

---

## 🔑 Default Credentials

The system seeds sample accounts automatically on first boot:

| Role | Username | Password | Linked Employee | Privileges |
|---|---|---|---|---|
| **ADMIN** | `admin` | `admin123` | System Administrator (#1) | Full administrative access (CRUD employees, departments, roles, company attendance, approve/reject leaves) |
| **EMPLOYEE** | `employee` | `employee123` | Jane Doe (#2) | View employees, personal check-in/check-out, apply for leave, view personal records |

*(On the login screen, click **👑 Admin Demo** or **👤 Employee Demo** to prefill credentials instantly).*

---

## 📡 REST API Endpoints

### 🔐 Authentication
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/auth/register` | Register a new user account | Public |
| `POST` | `/auth/login` | Login and obtain JWT token | Public |
| `GET` | `/auth/me` | Current user profile and linked employee | Authenticated |

### 📊 Dashboard & Metrics
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/dashboard/stats` | Organizational summary KPIs and department distribution | Authenticated |

### 👥 Employees
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/employees` | List employees (search, department filter, pagination) | Authenticated |
| `GET` | `/employees/{id}` | Get employee by ID | Authenticated |
| `POST` | `/employees` | Create employee | `ADMIN` |
| `PUT` | `/employees/{id}` | Update employee | `ADMIN` |
| `DELETE` | `/employees/{id}` | Delete employee | `ADMIN` |

### 🏢 Departments
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/departments` | List all departments | Authenticated |
| `GET` | `/departments/{id}` | Get department by ID | Authenticated |
| `POST` | `/departments` | Create department | `ADMIN` |
| `PUT` | `/departments/{id}` | Update department | `ADMIN` |
| `DELETE` | `/departments/{id}` | Delete department | `ADMIN` |

### 💼 Job Roles (Titles)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/roles` | List all job roles | Authenticated |
| `GET` | `/roles/{id}` | Get job role by ID | Authenticated |
| `POST` | `/roles` | Create job role | `ADMIN` |
| `PUT` | `/roles/{id}` | Update job role | `ADMIN` |
| `DELETE` | `/roles/{id}` | Delete job role | `ADMIN` |

### ⏱️ Attendance
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/attendance/checkin` | Check in for today | Authenticated (Own record / Admin) |
| `POST` | `/attendance/checkout` | Check out for today | Authenticated (Own record / Admin) |
| `GET` | `/attendance/today/{employeeId}` | Get today's attendance status | Authenticated (Own record / Admin) |
| `GET` | `/attendance/{employeeId}` | Get attendance history for employee (paginated) | Authenticated (Own record / Admin) |
| `GET` | `/attendance` | Company-wide attendance log (date filter, paginated) | `ADMIN` |

### 🏖️ Leave Requests
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/leave` | Submit a leave request | Authenticated (Own record / Admin) |
| `GET` | `/leave` | List leave requests (filtered by user if employee) | Authenticated |
| `PUT` | `/leave/{id}` | Approve or reject leave request | `ADMIN` |
| `DELETE` | `/leave/{id}` | Cancel a pending leave request | Authenticated (Owner only) |
