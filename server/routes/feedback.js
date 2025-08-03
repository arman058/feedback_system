import express from 'express';
import pool from '../config/database.js';
import { generateFeedbackPDF } from '../utils/pdfGenerator.js';
import pdfSigner from '../utils/pdfSigner.js';
import fs from 'fs/promises';
import path from 'path';

const router = express.Router();

// Get feedback questions
router.get('/questions', async (req, res) => {
  try {
    const [questions] = await pool.execute(
      'SELECT * FROM feedback_questions WHERE is_active = TRUE ORDER BY id'
    );
    res.json(questions);
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get faculty list for students
router.get('/faculty', async (req, res) => {
  try {
    const [faculty] = await pool.execute(
      'SELECT id, name, department FROM users WHERE role = "faculty" ORDER BY name'
    );
    res.json(faculty);
  } catch (error) {
    console.error('Get faculty error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit feedback
router.post('/submit', async (req, res) => {
  try {
    const { facultyId, courseName, academicYear, semester, responses } = req.body;
    const studentId = req.user.id;

    if (!facultyId || !courseName || !responses || responses.length === 0) {
      return res.status(400).json({ error: 'All feedback fields are required' });
    }

    // Get faculty information
    const [faculty] = await pool.execute(
      'SELECT name FROM users WHERE id = ? AND role = "faculty"',
      [facultyId]
    );

    if (faculty.length === 0) {
      return res.status(400).json({ error: 'Invalid faculty selected' });
    }

    // Get questions for PDF generation
    const [questions] = await pool.execute(
      'SELECT * FROM feedback_questions WHERE is_active = TRUE'
    );

    // Prepare data for PDF generation
    const feedbackData = {
      studentId,
      facultyId,
      facultyName: faculty[0].name,
      courseName,
      academicYear,
      semester,
      responses
    };

    // Generate signed PDF
    const pdfResult = await generateFeedbackPDF(feedbackData, questions);

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'uploads');
    try {
      await fs.access(uploadsDir);
    } catch {
      await fs.mkdir(uploadsDir, { recursive: true });
    }

    // Save PDF to filesystem
    const pdfFileName = `feedback_${studentId}_${facultyId}_${Date.now()}.pdf`;
    const pdfPath = path.join(uploadsDir, pdfFileName);
    await fs.writeFile(pdfPath, pdfResult.signedPdf);

    // Save feedback submission to database
    const [result] = await pool.execute(
      `INSERT INTO feedback_submissions 
       (student_id, faculty_id, course_name, academic_year, semester, submission_data, pdf_path, digital_signature) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        facultyId,
        courseName,
        academicYear,
        semester,
        JSON.stringify(responses),
        pdfFileName,
        pdfResult.signature
      ]
    );

    res.status(201).json({ 
      message: 'Feedback submitted successfully',
      feedbackId: result.insertId
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get feedback submissions based on role
router.get('/submissions', async (req, res) => {
  try {
    const { role, id } = req.user;
    let query = '';
    let params = [];

    switch (role) {
      case 'student':
        query = `
          SELECT fs.*, f.name as faculty_name, s.name as student_name 
          FROM feedback_submissions fs
          JOIN users f ON fs.faculty_id = f.id
          JOIN users s ON fs.student_id = s.id
          WHERE fs.student_id = ?
          ORDER BY fs.created_at DESC
        `;
        params = [id];
        break;

      case 'faculty':
        query = `
          SELECT fs.*, f.name as faculty_name, s.name as student_name 
          FROM feedback_submissions fs
          JOIN users f ON fs.faculty_id = f.id
          JOIN users s ON fs.student_id = s.id
          WHERE fs.faculty_id = ?
          ORDER BY fs.created_at DESC
        `;
        params = [id];
        break;

      case 'course_coordinator':
      case 'director':
      case 'trustee':
        query = `
          SELECT fs.*, f.name as faculty_name, s.name as student_name 
          FROM feedback_submissions fs
          JOIN users f ON fs.faculty_id = f.id
          JOIN users s ON fs.student_id = s.id
          ORDER BY fs.created_at DESC
        `;
        break;

      default:
        return res.status(403).json({ error: 'Unauthorized access' });
    }

    const [submissions] = await pool.execute(query, params);
    res.json(submissions);
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;