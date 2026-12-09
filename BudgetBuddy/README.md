# Budget Buddy
**Your friendly student money companion**

A full-stack personal finance web application designed for college students.

## Tech Stack
- **Frontend:** HTML, CSS, vanilla JavaScript, Chart.js, Lucide Icons
- **Backend:** Java 17, Spring Boot 3, Spring Security, JWT, BCrypt, Spring Data JPA
- **Database:** MySQL (`DECIMAL(12,2)` for all monetary fields)

## Setup Steps
1. **Create the MySQL Database:**
   Run `database/schema.sql` in MySQL Workbench or CLI (`mysql -u root -p < database/schema.sql`).
2. **Configure Backend:**
   Update `spring.datasource.username` and `spring.datasource.password` in `backend/src/main/resources/application.properties`.
3. **Run Spring Boot:**
   `cd backend && mvn spring-boot:run` (runs on `http://localhost:8080`).
4. **Open Frontend:**
   Serve `frontend/` with VS Code Live Server (`http://127.0.0.1:5500`) or any static HTTP server and open `index.html`.
