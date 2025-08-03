import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import pdfSigner from '../utils/pdfSigner.js';
import fs from 'fs/promises';
import path from 'path';

const router = express.Router();

// View PDF (in-app viewer)
router.get('/view/:id', async (req, res) => {
  try {
    const feedbackId = req.params.id;
    const { role, id: userId } = req.user;

    // Check permissions
    const [submissions] = await pool.execute(
      'SELECT * FROM feedback_submissions WHERE id = ?',
      [feedbackId]
    );

    if (submissions.length === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    const submission = submissions[0];

    // Role-based access control
    let hasAccess = false;
    switch (role) {
      case 'student':
        hasAccess = submission.student_id === userId;
        break;
      case 'faculty':
        hasAccess = submission.faculty_id === userId;
        break;
      case 'course_coordinator':
        // Course coordinators cannot view content, only download
        return res.status(403).json({ error: 'Course coordinators can only download PDFs' });
      case 'director':
      case 'trustee':
        hasAccess = true;
        break;
    }

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Read PDF file
    const pdfPath = path.join(process.cwd(), 'uploads', submission.pdf_path);
    const pdfBytes = await fs.readFile(pdfPath);

    // Verify PDF integrity
    const originalData = {
      studentId: submission.student_id,
      facultyId: submission.faculty_id,
      courseName: submission.course_name,
      submissionDate: submission.created_at
    };

    const isSignatureValid = pdfSigner.verifySignature(submission.digital_signature, originalData);
    
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'X-PDF-Status': isSignatureValid ? 'trusted' : 'tampered'
    });

    res.send(pdfBytes);
  } catch (error) {
    console.error('View PDF error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download PDF with PIN verification
router.post('/download/:id', async (req, res) => {
  try {
    const feedbackId = req.params.id;
    const { pin } = req.body;
    const { role, id: userId } = req.user;

    // Only trustees and directors can download to device
    if (!['trustee', 'director'].includes(role)) {
      return res.status(403).json({ error: 'Download to device not permitted for this role' });
    }

    // Verify PIN
    const [users] = await pool.execute(
      'SELECT download_pin FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0 || !users[0].download_pin) {
      return res.status(400).json({ error: 'Download PIN not set' });
    }

    const isPinValid = await bcrypt.compare(pin, users[0].download_pin);
    if (!isPinValid) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }

    // Get PDF
    const [submissions] = await pool.execute(
      'SELECT * FROM feedback_submissions WHERE id = ?',
      [feedbackId]
    );

    if (submissions.length === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    const submission = submissions[0];
    const pdfPath = path.join(process.cwd(), 'uploads', submission.pdf_path);
    const pdfBytes = await fs.readFile(pdfPath);

    // Verify integrity
    const originalData = {
      studentId: submission.student_id,
      facultyId: submission.faculty_id,
      courseName: submission.course_name,
      submissionDate: submission.created_at
    };

    const isSignatureValid = pdfSigner.verifySignature(submission.digital_signature, originalData);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="feedback_${submission.course_name}_${submission.created_at}.pdf"`,
      'X-PDF-Status': isSignatureValid ? 'trusted' : 'tampered'
    });

    res.send(pdfBytes);
  } catch (error) {
    console.error('Download PDF error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Share PDF between roles
router.post('/share/:id', async (req, res) => {
  try {
    const feedbackId = req.params.id;
    const { shareToRole } = req.body;
    const { role: userRole, id: userId } = req.user;

    // Define sharing permissions
    const sharePermissions = {
      'faculty': ['trustee', 'director', 'course_coordinator'],
      'course_coordinator': ['director', 'trustee'],
      'director': ['trustee'],
      'trustee': []
    };

    if (!sharePermissions[userRole] || !sharePermissions[userRole].includes(shareToRole)) {
      return res.status(403).json({ error: 'Not authorized to share to this role' });
    }

    // Get submission and verify integrity
    const [submissions] = await pool.execute(
      'SELECT * FROM feedback_submissions WHERE id = ?',
      [feedbackId]
    );

    if (submissions.length === 0) {
      return res.status(404).json({ error: 'Feedback not found' });
    }

    const submission = submissions[0];

    // Verify PDF integrity
    const originalData = {
      studentId: submission.student_id,
      facultyId: submission.faculty_id,
      courseName: submission.course_name,
      submissionDate: submission.created_at
    };

    const isSignatureValid = pdfSigner.verifySignature(submission.digital_signature, originalData);
    const status = isSignatureValid ? 'trusted' : 'tampered';

    // Get users with the target role
    const [targetUsers] = await pool.execute(
      'SELECT id FROM users WHERE role = ?',
      [shareToRole]
    );

    // Create share records
    for (const targetUser of targetUsers) {
      await pool.execute(
        'INSERT INTO pdf_shares (feedback_id, shared_by, shared_to, share_type, status) VALUES (?, ?, ?, ?, ?)',
        [feedbackId, userId, targetUser.id, 'view', status]
      );
    }

    res.json({ 
      message: `PDF shared successfully to ${shareToRole}s`,
      status: status
    });
  } catch (error) {
    console.error('Share PDF error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get shared PDFs
router.get('/shared', async (req, res) => {
  try {
    const userId = req.user.id;

    const [shares] = await pool.execute(`
      SELECT ps.*, fs.course_name, fs.created_at as submission_date,
             f.name as faculty_name, s.name as student_name,
             sharer.name as shared_by_name
      FROM pdf_shares ps
      JOIN feedback_submissions fs ON ps.feedback_id = fs.id
      JOIN users f ON fs.faculty_id = f.id
      JOIN users s ON fs.student_id = s.id
      JOIN users sharer ON ps.shared_by = sharer.id
      WHERE ps.shared_to = ?
      ORDER BY ps.created_at DESC
    `, [userId]);

    res.json(shares);
  } catch (error) {
    console.error('Get shared PDFs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;