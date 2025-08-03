# Secure Feedback System

A comprehensive university feedback system with digital signatures, role-based access control, and secure PDF management.

## Features

### Security Features
- Digital signatures for PDF integrity verification
- Role-based access control (Student, Faculty, Course Coordinator, Director, Trustee)
- PDF tampering detection
- PIN-protected downloads for sensitive roles
- Secure authentication with JWT tokens

### Core Functionality
- Student feedback submission with faculty ratings
- Automated PDF generation with digital signatures
- Custom PDF viewer (no device downloads by default)
- Role-based PDF sharing workflows
- Comprehensive audit trails

### Roles and Permissions

#### Student
- Submit feedback for faculty
- View their own submissions
- Cannot share or download PDFs

#### Faculty  
- View feedback received about them
- Share PDFs with course coordinators, directors, and trustees
- Cannot download to device

#### Course Coordinator
- Cannot view PDF content directly
- Can download PDFs and share with directors and trustees
- Manages course-level feedback oversight

#### Director
- Full access to view all feedback
- Can download PDFs with PIN verification
- Can share PDFs with trustees

#### Trustee
- Highest level access to all feedback
- Can download PDFs with PIN verification
- Ultimate oversight authority

## Technology Stack

### Backend
- Node.js with Express.js
- MySQL database
- JWT authentication
- PDF-lib for PDF generation
- Node-forge for digital signatures
- bcryptjs for password hashing

### Frontend  
- React with Vite
- Tailwind CSS for styling
- Lucide React for icons
- React Router for navigation

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- MySQL database
- Git

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   cd server && npm install
   ```

3. Configure MySQL database:
   - Create a database named `feedback_system`
   - Update `server/.env` with your database credentials

4. Start the backend server:
   ```bash
   cd server && npm run dev
   ```

5. Start the frontend development server:
   ```bash
   npm run dev
   ```

### Database Setup
The application automatically creates necessary tables and inserts sample data on first run.

### Default Users
- **Student**: student@university.edu / password
- **Faculty**: faculty@university.edu / password  
- **Course Coordinator**: coordinator@university.edu / password
- **Director**: director@university.edu / password
- **Trustee**: admin@university.edu / password

## Security Features

### PDF Digital Signatures
- Each PDF is digitally signed upon generation
- Signatures include metadata about the submission
- Tampering detection through hash verification
- Watermarking for document authenticity

### Access Controls
- JWT-based authentication
- Role-based route protection
- PIN verification for sensitive downloads
- Audit logging for all PDF operations

### Data Protection
- Encrypted password storage
- Secure PIN storage with bcrypt
- HTTPS ready (configure SSL certificates)
- SQL injection protection with parameterized queries

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/set-pin` - Set download PIN

### Feedback
- `GET /api/feedback/questions` - Get feedback questions
- `GET /api/feedback/faculty` - Get faculty list
- `POST /api/feedback/submit` - Submit feedback
- `GET /api/feedback/submissions` - Get submissions by role

### PDF Management
- `GET /api/pdf/view/:id` - View PDF in browser
- `POST /api/pdf/download/:id` - Download PDF with PIN
- `POST /api/pdf/share/:id` - Share PDF between roles
- `GET /api/pdf/shared` - Get PDFs shared with user

## Production Deployment

### Environment Variables
Update `server/.env` for production:
- Use strong JWT secrets
- Configure production database
- Set NODE_ENV=production
- Configure SSL certificates

### Security Considerations
- Enable HTTPS in production
- Configure CORS for production domains
- Set up database backups
- Implement rate limiting
- Configure proper firewall rules
- Regular security audits

### Database Optimization
- Add proper indexes for performance
- Configure connection pooling
- Set up read replicas if needed
- Implement backup strategies

## License
This project is licensed under the MIT License.