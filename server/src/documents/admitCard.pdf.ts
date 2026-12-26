import { university, type AdmitCardCourse } from '@ums/shared';
import { formatDocumentDate, formatExamDate } from './dates';
import { colors, CONTENT_WIDTH, LetterheadPdf, PAGE, SIGNATURE_HEIGHT, type Column } from './letterhead';

interface AdmitCardInput {
  semester: string;
  student: { name: string; studentId: string; program: string; batch: number; cohort: string };
  courses: AdmitCardCourse[];
  printedAt: Date;
}

const columns: Column[] = [
  { header: 'Course', width: 72, isBold: true },
  { header: 'Title', width: CONTENT_WIDTH - 352 },
  { header: 'Date', width: 105 },
  { header: 'Time', width: 80 },
  { header: 'Room', width: 95 },
];

const notes = [
  'Bring this card and your student ID card to every exam.',
  'Be in the exam room 15 minutes before the exam starts.',
  'Dates and rooms can change. Download the card again before the first exam.',
];
const NOTES_HEIGHT = 66;

export function renderAdmitCard({ semester, student, courses, printedAt }: AdmitCardInput): Promise<Buffer> {
  const pdf = new LetterheadPdf({
    title: 'Admit Card',
    runningTitle: `Admit Card ${semester}, ${student.name}, ${student.studentId}`,
    footerNote: `Printed on ${formatDocumentDate(printedAt)}`,
  });

  const top = pdf.y;
  const qrSize = 92;
  // Plain text, so any phone shows the details without a connection.
  const details = [
    `${university.shortName} admit card, ${university.documents.mark}`,
    student.studentId,
    student.name,
    semester,
    courses.map((course) => course.name).join(', '),
  ].join('\n');
  pdf.qr(details, PAGE.width - PAGE.margin - qrSize, top - 36, qrSize, 'Card details');

  const width = CONTENT_WIDTH - qrSize - 28;
  const half = width / 2;
  const rows: [string, string][][] = [
    [['Student', student.name], ['Student ID', student.studentId]],
    [['Program', student.program]],
    [['Batch and cohort', `${student.batch}, ${student.cohort}`], ['Semester', semester]],
  ];
  for (const row of rows) {
    const cell = row.length === 1 ? width : half;
    const heights = row.map(([label, value], index) =>
      pdf.fact(label, value, PAGE.margin + index * half, pdf.y, cell - 12),
    );
    pdf.y += Math.max(...heights) + 5;
  }
  pdf.y = Math.max(pdf.y, top + qrSize - 20) + 12;

  const drawTitle = (suffix = '') => {
    pdf.write(`Exam schedule${suffix}`, PAGE.margin, pdf.y, CONTENT_WIDTH, {
      size: 11,
      font: 'extrabold',
      color: colors.navy,
    });
    pdf.y += 20;
    pdf.tableHeader(columns);
  };
  drawTitle();
  for (const { name, title, exam } of courses) {
    const cells = exam
      ? [name, title, formatExamDate(exam.date), `${exam.start}-${exam.end}`, exam.room]
      : [name, title, 'Not set yet', '', ''];
    if (pdf.reserve(pdf.rowHeight(columns, cells))) drawTitle(', continued');
    pdf.tableRow(columns, cells);
  }
  pdf.y += 18;

  pdf.reserve(NOTES_HEIGHT + SIGNATURE_HEIGHT);
  notes.forEach((note, index) => {
    pdf.y += pdf.write(`${index + 1}. ${note}`, PAGE.margin, pdf.y, CONTENT_WIDTH, { size: 8.5 }) + 4;
  });
  pdf.y += 8;
  pdf.signature();
  return pdf.finish();
}
