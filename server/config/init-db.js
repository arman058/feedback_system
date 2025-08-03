import pool from './database.js';

const initDatabase = async () => {
  try {
    // Users table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('student', 'faculty', 'course_coordinator', 'director', 'trustee') NOT NULL,
        name VARCHAR(255) NOT NULL,
        department VARCHAR(255),
        download_pin VARCHAR(4),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Feedback questions table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS feedback_questions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        question TEXT NOT NULL,
        question_type ENUM('rating', 'text') DEFAULT 'rating',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Feedback submissions table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS feedback_submissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        faculty_id INT NOT NULL,
        course_name VARCHAR(255) NOT NULL,
        academic_year VARCHAR(20) NOT NULL,
        semester VARCHAR(20) NOT NULL,
        submission_data JSON NOT NULL,
        pdf_path VARCHAR(500),
        digital_signature TEXT,
        is_tampered BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES users(id),
        FOREIGN KEY (faculty_id) REFERENCES users(id)
      )
    `);

    // PDF shares table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS pdf_shares (
        id INT AUTO_INCREMENT PRIMARY KEY,
        feedback_id INT NOT NULL,
        shared_by INT NOT NULL,
        shared_to INT NOT NULL,
        share_type ENUM('view', 'download') NOT NULL,
        status ENUM('trusted', 'tampered') DEFAULT 'trusted',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (feedback_id) REFERENCES feedback_submissions(id),
        FOREIGN KEY (shared_by) REFERENCES users(id),
        FOREIGN KEY (shared_to) REFERENCES users(id)
      )
    `);

    // Insert default feedback questions
    await pool.execute(`
      INSERT IGNORE INTO feedback_questions (question, question_type) VALUES
      ('How would you rate the faculty teaching methodology?', 'rating'),
      ('How would you rate the faculty knowledge of the subject?', 'rating'),
      ('How would you rate the faculty communication skills?', 'rating'),
      ('How would you rate the faculty punctuality?', 'rating'),
      ('How would you rate the faculty availability for doubt clearing?', 'rating'),
      ('Any additional comments about the faculty:', 'text')
    `);

    // Insert default users for testing
    // await pool.execute(`
    //   INSERT IGNORE INTO users (email, password, role, name, department) VALUES
    //   ('admin@university.edu', '$2a$10$example', 'trustee', 'System Admin', 'Administration'),
    //   ('director@university.edu', '$2a$10$example', 'director', 'John Director', 'Academic'),
    //   ('coordinator@university.edu', '$2a$10$example', 'course_coordinator', 'Jane Coordinator', 'Computer Science'),
    //   ('faculty@university.edu', '$2a$10$example', 'faculty', 'Dr. Smith', 'Computer Science'),
    //   ('student@university.edu', '$2a$10$example', 'student', 'Alex Student', 'Computer Science')
    // `);

    console.log('Database tables created successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
};

export default initDatabase;