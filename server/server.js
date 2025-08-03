import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import initDatabase from './config/init-db.js';
import { authenticateToken } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import feedbackRoutes from './routes/feedback.js';
import pdfRoutes from './routes/pdf.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize database
await initDatabase();

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/feedback', authenticateToken, feedbackRoutes);
app.use('/api/pdf', authenticateToken, pdfRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Feedback system backend is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});