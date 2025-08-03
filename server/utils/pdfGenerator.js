import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import pdfSigner from './pdfSigner.js';

export const generateFeedbackPDF = async (feedbackData, questions) => {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]); // Letter size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let yPosition = 750;

    // Header
    page.drawText('FACULTY FEEDBACK REPORT', {
      x: 200,
      y: yPosition,
      size: 18,
      font: boldFont,
      color: rgb(0, 0, 0),
    });

    yPosition -= 40;

    // Faculty information
    page.drawText(`Faculty: ${feedbackData.facultyName}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: boldFont,
    });

    yPosition -= 20;

    page.drawText(`Course: ${feedbackData.courseName}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: font,
    });

    yPosition -= 20;

    page.drawText(`Academic Year: ${feedbackData.academicYear} - Semester: ${feedbackData.semester}`, {
      x: 50,
      y: yPosition,
      size: 12,
      font: font,
    });

    yPosition -= 40;

    // Feedback responses
    page.drawText('Feedback Responses:', {
      x: 50,
      y: yPosition,
      size: 14,
      font: boldFont,
    });

    yPosition -= 30;

    feedbackData.responses.forEach((response, index) => {
      const question = questions.find(q => q.id === response.questionId);
      if (question) {
        // Question
        page.drawText(`${index + 1}. ${question.question}`, {
          x: 50,
          y: yPosition,
          size: 11,
          font: font,
        });

        yPosition -= 20;

        // Answer
        if (question.question_type === 'rating') {
          page.drawText(`Rating: ${response.answer}/5`, {
            x: 70,
            y: yPosition,
            size: 10,
            font: font,
            color: rgb(0.2, 0.4, 0.8),
          });
        } else {
          const words = response.answer.split(' ');
          let line = '';
          for (const word of words) {
            const testLine = line + word + ' ';
            if (testLine.length > 70) {
              page.drawText(line, {
                x: 70,
                y: yPosition,
                size: 10,
                font: font,
              });
              yPosition -= 15;
              line = word + ' ';
            } else {
              line = testLine;
            }
          }
          if (line) {
            page.drawText(line, {
              x: 70,
              y: yPosition,
              size: 10,
              font: font,
            });
          }
        }

        yPosition -= 30;

        if (yPosition < 50) {
          const newPage = pdfDoc.addPage([612, 792]);
          yPosition = 750;
        }
      }
    });

    // Footer
    page.drawText(`Generated on: ${new Date().toLocaleString()}`, {
      x: 50,
      y: 50,
      size: 8,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
    });

    page.drawText('This document is digitally signed and tamper-evident', {
      x: 50,
      y: 35,
      size: 8,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
    });

    const pdfBytes = await pdfDoc.save();

    // Sign the PDF
    const signedResult = await pdfSigner.signPDF(pdfBytes, {
      studentId: feedbackData.studentId,
      facultyId: feedbackData.facultyId,
      courseName: feedbackData.courseName,
      submissionDate: new Date().toISOString()
    });

    return signedResult;
  } catch (error) {
    throw new Error(`PDF generation failed: ${error.message}`);
  }
};