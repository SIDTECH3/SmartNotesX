import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const generatePDF = (content, filename) => {
  return new Promise((resolve, reject) => {
    try {
      // Create PDF document
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50
      });

      // Setup file output
      const filePath = path.join(__dirname, '../../uploads', filename);
      const writeStream = fs.createWriteStream(filePath);

      doc.pipe(writeStream);

      // Add content to PDF
      doc.fontSize(20).font('Helvetica-Bold').text(content.title || 'Document', { align: 'center' });
      doc.moveDown();
      doc.fontSize(10).font('Helvetica').text(content.body || '', { align: 'left' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(filePath);
      });

      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

export const exportNotesAsPDF = async (topic, content) => {
  const filename = `notes_${topic.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
  
  return generatePDF({
    title: `Notes: ${topic}`,
    body: content
  }, filename);
};
