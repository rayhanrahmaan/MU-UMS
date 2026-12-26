import { GRADE_SCALE, type TranscriptSemester, type TranscriptSnapshot } from '@ums/shared';
import { formatDocumentDate } from './dates';
import { colors, CONTENT_WIDTH, LetterheadPdf, PAGE, SIGNATURE_HEIGHT, type Column } from './letterhead';

interface TranscriptPdfInput {
  serial: string;
  issuedAt: Date;
  /** Full address of the public page. */
  verifyUrl: string;
  snapshot: TranscriptSnapshot;
}

const columns: Column[] = [
  { header: 'Course', width: 70, isBold: true },
  { header: 'Title', width: CONTENT_WIDTH - 235 },
  { header: 'Credits', width: 55, align: 'right' },
  { header: 'Grade', width: 50, align: 'center', isBold: true },
  { header: 'Points', width: 60, align: 'right' },
];

const TITLE_HEIGHT = 20;
const TABLE_HEADER_HEIGHT = 15;
const TOTAL_HEIGHT = 34;
const SCALE_HEIGHT = 92;

function drawStudent(pdf: LetterheadPdf, { serial, issuedAt, verifyUrl, snapshot }: TranscriptPdfInput) {
  const { student } = snapshot;
  const top = pdf.y;
  const qrSize = 92;
  pdf.qr(verifyUrl, PAGE.width - PAGE.margin - qrSize, top - 36, qrSize, 'Scan to verify');

  const width = CONTENT_WIDTH - qrSize - 28;
  const half = width / 2;
  const x = PAGE.margin;
  const rows: [string, string][][] = [
    [['Student', student.name], ['Student ID', student.studentId]],
    [['Program', student.program]],
    [['Batch and cohort', `${student.batch}, ${student.cohort}`], ['Date of issue', formatDocumentDate(issuedAt)]],
    [['Serial number', serial]],
  ];
  for (const row of rows) {
    const cell = row.length === 1 ? width : half;
    const heights = row.map(([label, value], index) => pdf.fact(label, value, x + index * half, pdf.y, cell - 12));
    pdf.y += Math.max(...heights) + 5;
  }
  pdf.y = Math.max(pdf.y, top + qrSize - 20) + 4;
}

function drawSummary(pdf: LetterheadPdf, { cgpa, completedCredits, totalCredits }: TranscriptSnapshot) {
  const height = 36;
  pdf.doc.save();
  // Lets the watermark show through.
  pdf.doc.fillOpacity(0.7).roundedRect(PAGE.margin, pdf.y, CONTENT_WIDTH, height, 6).fill(colors.fill);
  pdf.doc.restore();
  const label = { size: 9 } as const;
  const value = { size: 17, font: 'extrabold', color: colors.navy } as const;
  pdf.write('CGPA', PAGE.margin + 14, pdf.y + 12, 40, label);
  pdf.write(cgpa.toFixed(2), PAGE.margin + 50, pdf.y + 7, 80, value);
  pdf.write('Completed credits', PAGE.margin + 190, pdf.y + 12, 100, label);
  pdf.write(`${completedCredits} of ${totalCredits}`, PAGE.margin + 286, pdf.y + 7, 200, value);
  pdf.y += height + 14;
}

function drawSemester(pdf: LetterheadPdf, semester: TranscriptSemester) {
  const rows = semester.courses.map((course) => [
    course.code,
    course.title,
    String(course.credits),
    course.grade,
    course.gradePoint.toFixed(2),
  ]);
  const heights = rows.map((row) => pdf.rowHeight(columns, row));
  const drawTitle = (suffix = '') => {
    pdf.write(`${semester.name}${suffix}`, PAGE.margin, pdf.y, CONTENT_WIDTH, {
      size: 11,
      font: 'extrabold',
      color: colors.navy,
    });
    pdf.y += TITLE_HEIGHT;
    pdf.tableHeader(columns);
  };

  // A title never stands alone at the end of a page, and a short semester stays on one page.
  const all = heights.reduce((sum, height) => sum + height, 0);
  const start = rows.length <= 8 ? all + TOTAL_HEIGHT : heights.slice(0, 3).reduce((sum, height) => sum + height, 0);
  pdf.reserve(TITLE_HEIGHT + TABLE_HEADER_HEIGHT + start);
  drawTitle();
  rows.forEach((row, index) => {
    // The last row stays together with the totals.
    const isLast = index === rows.length - 1;
    if (pdf.reserve(heights[index]! + (isLast ? TOTAL_HEIGHT : 0))) drawTitle(', continued');
    pdf.tableRow(columns, row);
  });
  pdf.write(
    `Credits ${semester.credits}     GPA ${semester.gpa.toFixed(2)}     CGPA ${semester.cgpa.toFixed(2)}`,
    PAGE.margin,
    pdf.y + 5,
    CONTENT_WIDTH - 4,
    { size: 9, font: 'bold', color: colors.navy, align: 'right' },
  );
  pdf.y += TOTAL_HEIGHT;
}

function drawScale(pdf: LetterheadPdf) {
  pdf.write('UGC grading scale', PAGE.margin, pdf.y, CONTENT_WIDTH, { size: 9, font: 'extrabold', color: colors.navy });
  pdf.y += 15;
  const width = CONTENT_WIDTH / GRADE_SCALE.length;
  GRADE_SCALE.forEach((band, index) => {
    const x = PAGE.margin + index * width;
    const isLowest = index === GRADE_SCALE.length - 1;
    const range = isLowest ? `Below ${GRADE_SCALE[index - 1]!.min}` : `${band.min}+`;
    pdf.doc.rect(x, pdf.y, width, 40).lineWidth(0.5).strokeColor(colors.line).stroke();
    pdf.write(band.grade, x, pdf.y + 4, width, { size: 9, font: 'bold', color: colors.navy, align: 'center' });
    pdf.write(band.point.toFixed(2), x, pdf.y + 16, width, { size: 7.5, align: 'center' });
    pdf.write(range, x, pdf.y + 27, width, { size: 7.5, align: 'center' });
  });
  pdf.y += 46;
  pdf.write(
    'Each box shows the grade, its points and the marks out of 100. Every attempt is listed. The CGPA counts the best result of each course, and an F counts as 0.',
    PAGE.margin,
    pdf.y,
    CONTENT_WIDTH,
    { size: 7.5 },
  );
  pdf.y += 26;
}

export function renderTranscript(input: TranscriptPdfInput): Promise<Buffer> {
  const { serial, snapshot, verifyUrl } = input;
  const pdf = new LetterheadPdf({
    title: 'Academic Transcript',
    runningTitle: `Academic Transcript ${serial}, ${snapshot.student.name}, ${snapshot.student.studentId}`,
    footerNote: `Check this document at ${verifyUrl}`,
  });
  drawStudent(pdf, input);
  drawSummary(pdf, snapshot);
  for (const semester of snapshot.semesters) drawSemester(pdf, semester);
  pdf.reserve(SCALE_HEIGHT + SIGNATURE_HEIGHT);
  drawScale(pdf);
  pdf.signature();
  return pdf.finish();
}
