import { jsPDF } from 'jspdf';
import type { ExcuseInput } from '../types';
import { buildLeaveLetterContent } from './excuseTemplates';

export function downloadFormalLeavePdf(input: ExcuseInput): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const content = buildLeaveLetterContent(input);
  const left = 22;
  const maxWidth = 166;
  let y = 26;

  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`Date: ${content.dateStr}`, left, y);
  y += 12;

  doc.text('To,', left, y);
  y += 6;
  for (const line of content.toLines) {
    doc.text(line, left, y);
    y += 6;
  }

  y += 6;
  doc.setFont('times', 'bold');
  const subjectLines = doc.splitTextToSize(content.subject, maxWidth);
  doc.text(subjectLines, left, y);
  y += subjectLines.length * 6 + 8;

  doc.setFont('times', 'normal');
  doc.text(content.salutation, left, y);
  y += 10;

  for (const para of content.bodyParagraphs) {
    const wrapped = doc.splitTextToSize(para, maxWidth);
    doc.text(wrapped, left, y);
    y += wrapped.length * 6 + 6;
  }

  y += 6;
  for (const closing of content.closingLines) {
    doc.text(closing, left, y);
    y += 7;
  }

  const slug = (input.eventSituation || 'leave-application')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const filename = `leave-application-${slug || 'swoosh'}.pdf`;
  doc.save(filename);
  return filename;
}
