import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import PDFDocument from 'pdfkit';
import { encode } from 'uqr';
import { university } from '@ums/shared';
import { env } from '../config/env';

const require = createRequire(import.meta.url);
const fontFile = (folder: string) =>
  require.resolve(`@expo-google-fonts/montserrat/${folder}/Montserrat_${folder}.ttf`);

/** Montserrat with Latin, Vietnamese and Cyrillic letters. */
const fonts = { medium: '500Medium', semibold: '600SemiBold', bold: '700Bold', extrabold: '800ExtraBold' };
export type FontName = keyof typeof fonts;

export const colors = {
  navy: '#141B4D',
  crimson: '#E31E24',
  grey: '#A9AEB9',
  slate: '#525252',
  line: '#D5DAE6',
  fill: '#F1F3F9',
};

/** A4 in points. */
export const PAGE = { width: 595.28, height: 841.89, margin: 42 };
export const CONTENT_WIDTH = PAGE.width - 2 * PAGE.margin;
/** Content ends here. The footer stands below. */
const CONTENT_BOTTOM = PAGE.height - 66;
const SLANT = Math.tan((18 * Math.PI) / 180);
const LOGO_RATIO = 1632 / 392;

/** The built client holds the logo in production, and the client folder in development. */
function findLogo(): string {
  const name = university.images.logo.replace(/^\//, '');
  const file = [resolve(env.CLIENT_DIST), resolve('../client/public'), resolve('client/public')]
    .map((folder) => join(folder, name))
    .find((path) => existsSync(path));
  if (!file) throw new Error('The logo for documents was not found. Build the client first');
  return file;
}

interface TextStyle {
  size: number;
  font?: FontName;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

export interface Column {
  header: string;
  width: number;
  align?: TextStyle['align'];
  isBold?: boolean;
}

export interface LetterheadOptions {
  title: string;
  /** Stands in the small header of the second page and later ones. */
  runningTitle: string;
  /** Extra line in the footer of every page. */
  footerNote: string;
}

/**
 * One A4 document with the letterhead, the watermark and page numbers. Every text has a fixed place that
 * this class calculates, and `reserve` starts a new page before something would not fit.
 */
export class LetterheadPdf {
  readonly doc: PDFKit.PDFDocument;
  /** Where the next content goes. */
  y = 0;
  private readonly logo = findLogo();
  private readonly chunks: Buffer[] = [];
  private readonly finished: Promise<Buffer>;

  constructor(private readonly options: LetterheadOptions) {
    this.doc = new PDFDocument({
      size: 'A4',
      // No automatic page breaks. The class decides where a page ends.
      margins: { top: 0, right: 0, bottom: 0, left: 0 },
      autoFirstPage: false,
      bufferPages: true,
      info: { Title: options.runningTitle, Author: university.name, Subject: university.projectNotice },
    });
    this.finished = new Promise((done, fail) => {
      this.doc.on('data', (chunk: Buffer) => this.chunks.push(chunk));
      this.doc.on('end', () => done(Buffer.concat(this.chunks)));
      this.doc.on('error', fail);
    });
    for (const [name, folder] of Object.entries(fonts)) this.doc.registerFont(name, fontFile(folder));
    this.addFirstPage();
  }

  private use({ size, font = 'medium', color = colors.slate }: TextStyle) {
    this.doc.font(font).fontSize(size).fillColor(color);
  }

  private widthOf(text: string) {
    return this.doc.widthOfString(text, { features: ['tnum'] });
  }

  /** Splits a text into lines that fit the width. A word that is too long is cut into pieces. */
  wrap(text: string, width: number, style: TextStyle): string[] {
    this.use(style);
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(/\s+/).filter(Boolean)) {
      const longer = line ? `${line} ${word}` : word;
      if (this.widthOf(longer) <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const letter of word) {
        if (line && this.widthOf(line + letter) > width) {
          lines.push(line);
          line = '';
        }
        line += letter;
      }
    }
    return line ? [...lines, line] : lines;
  }

  /** Writes text at a fixed place and returns the height that it needed. */
  write(text: string, x: number, y: number, width: number, style: TextStyle): number {
    const lines = this.wrap(text, width, style);
    const lineHeight = style.size * 1.32;
    lines.forEach((line, index) => {
      const free = width - this.widthOf(line);
      const shift = style.align === 'right' ? free : style.align === 'center' ? free / 2 : 0;
      this.doc.text(line, x + shift, y + index * lineHeight, { lineBreak: false, features: ['tnum'] });
    });
    return Math.max(1, lines.length) * lineHeight;
  }

  line(y: number, color = colors.line, width = 0.7) {
    this.doc
      .moveTo(PAGE.margin, y)
      .lineTo(PAGE.width - PAGE.margin, y)
      .lineWidth(width)
      .strokeColor(color)
      .stroke();
  }

  private band(x: number, width: number, top: number, height: number, color: string) {
    const shift = height * SLANT;
    this.doc
      .polygon([x + shift, top], [x + width + shift, top], [x + width, top + height], [x, top + height])
      .fill(color);
  }

  private stripes(height: number) {
    this.doc.save();
    this.doc.rect(0, 0, PAGE.width, height).clip();
    this.band(PAGE.width - 128, 24, 0, height, colors.crimson);
    this.band(PAGE.width - 96, 11, 0, height, colors.grey);
    this.band(PAGE.width - 77, 160, 0, height, colors.navy);
    this.doc.restore();
  }

  /** Drawn first, so every text stands on top of it. */
  private watermark() {
    const { doc } = this;
    const width = 380;
    doc.save();
    doc.opacity(0.07);
    doc.image(this.logo, (PAGE.width - width) / 2, (PAGE.height - width / LOGO_RATIO) / 2, { width });
    doc.restore();

    doc.save();
    doc.opacity(0.11);
    doc.rotate(-52, { origin: [PAGE.width / 2, PAGE.height / 2] });
    this.use({ size: 104, font: 'extrabold', color: colors.crimson });
    const { mark } = university.documents;
    doc.text(mark, (PAGE.width - doc.widthOfString(mark)) / 2, PAGE.height / 2 - 62, { lineBreak: false });
    doc.restore();
  }

  private addFirstPage() {
    const { doc, options } = this;
    doc.addPage();
    this.watermark();
    this.stripes(66);
    doc.image(this.logo, PAGE.margin, 30, { height: 38 });
    const { address, email } = university;
    this.write(
      `${address.area}, ${address.city}, ${address.country}. ${email}`,
      PAGE.margin,
      76,
      CONTENT_WIDTH,
      { size: 8 },
    );
    this.line(94, colors.navy, 1.2);
    this.band(PAGE.margin, 6, 112, 18, colors.crimson);
    this.use({ size: 18, font: 'extrabold', color: colors.navy });
    const titleX = PAGE.margin + 20;
    const titleWidth = this.widthOf(options.title);
    doc.text(options.title, titleX, 110, { lineBreak: false, features: ['tnum'] });

    // The mark is also a solid label, because a faint watermark can disappear on a copy.
    const { mark } = university.documents;
    this.use({ size: 8, font: 'extrabold', color: colors.crimson });
    const markWidth = this.widthOf(mark) + 14;
    const markX = titleX + titleWidth + 12;
    doc.roundedRect(markX, 114, markWidth, 15, 3).lineWidth(1).strokeColor(colors.crimson).stroke();
    doc.text(mark, markX + 7, 117, { lineBreak: false, features: ['tnum'] });
    this.y = 146;
  }

  private addNextPage() {
    const { doc, options } = this;
    doc.addPage();
    this.watermark();
    this.stripes(44);
    doc.image(this.logo, PAGE.margin, 20, { height: 24 });
    this.write(options.runningTitle, PAGE.margin, 54, CONTENT_WIDTH, {
      size: 8.5,
      font: 'bold',
      color: colors.navy,
    });
    this.line(72, colors.navy, 1.2);
    this.y = 88;
  }

  /** Starts a new page when the space is not free. Returns true when it did. */
  reserve(height: number): boolean {
    if (this.y + height <= CONTENT_BOTTOM) return false;
    this.addNextPage();
    return true;
  }

  /** A small label with its value below. Returns the full height. */
  fact(label: string, value: string, x: number, y: number, width: number): number {
    this.write(label, x, y, width, { size: 7.5 });
    return 11 + this.write(value, x, y + 10, width, { size: 10, font: 'semibold', color: colors.navy });
  }

  qr(value: string, x: number, y: number, size: number, caption: string) {
    const { data, size: count } = encode(value, { ecc: 'M', border: 2 });
    const cell = size / count;
    this.doc.rect(x, y, size, size).fill('white');
    data.forEach((row, rowIndex) => {
      for (let start = 0; start < count; start += 1) {
        if (!row[start]) continue;
        let end = start;
        while (row[end + 1]) end += 1;
        this.doc.rect(x + start * cell, y + rowIndex * cell, (end - start + 1) * cell, cell);
        start = end;
      }
    });
    this.doc.fill('black');
    this.write(caption, x - 10, y + size + 2, size + 20, { size: 7, font: 'semibold', align: 'center' });
  }

  tableHeader(columns: Column[]) {
    let x = PAGE.margin;
    for (const { header, width, align } of columns) {
      this.write(header, x + 4, this.y, width - 8, { size: 7.5, font: 'bold', color: colors.navy, align });
      x += width;
    }
    this.y += 14;
    this.line(this.y, colors.navy, 0.8);
    this.y += 1;
  }

  private readonly cellStyle = ({ isBold, align }: Column): TextStyle => ({
    size: 9,
    font: isBold ? 'bold' : 'medium',
    color: isBold ? colors.navy : '#333333',
    align,
  });

  rowHeight(columns: Column[], cells: string[]): number {
    const lines = columns.map((column, index) =>
      Math.max(1, this.wrap(cells[index]!, column.width - 8, this.cellStyle(column)).length),
    );
    return Math.max(...lines) * 9 * 1.32 + 6;
  }

  tableRow(columns: Column[], cells: string[]) {
    const height = this.rowHeight(columns, cells);
    let x = PAGE.margin;
    columns.forEach((column, index) => {
      this.write(cells[index]!, x + 4, this.y + 3, column.width - 8, this.cellStyle(column));
      x += column.width;
    });
    this.y += height;
    this.line(this.y, colors.line, 0.5);
  }

  /** Space above a line for the signature. `SIGNATURE_HEIGHT` must be reserved before. */
  signature() {
    const width = 190;
    const x = PAGE.width - PAGE.margin - width;
    const y = this.y + 48;
    this.doc.moveTo(x, y).lineTo(x + width, y).lineWidth(0.8).strokeColor(colors.navy).stroke();
    this.write(university.documents.signatory, x, y + 5, width, {
      size: 9,
      font: 'bold',
      color: colors.navy,
      align: 'center',
    });
    this.write(university.name, x, y + 18, width, { size: 8, align: 'center' });
    this.y = y + 32;
  }

  /** Writes the footers, now that the number of pages is known, and returns the file. */
  finish(): Promise<Buffer> {
    const { start, count } = this.doc.bufferedPageRange();
    const top = PAGE.height - 50;
    for (let index = 0; index < count; index += 1) {
      this.doc.switchToPage(start + index);
      this.line(top);
      this.write(university.projectNotice, PAGE.margin, top + 6, CONTENT_WIDTH - 70, { size: 6.5, font: 'semibold' });
      this.write(this.options.footerNote, PAGE.margin, top + 16, CONTENT_WIDTH - 70, { size: 6.5 });
      this.write(`Page ${index + 1} of ${count}`, PAGE.width - PAGE.margin - 66, top + 6, 66, {
        size: 7.5,
        font: 'bold',
        color: colors.navy,
        align: 'right',
      });
    }
    this.doc.end();
    return this.finished;
  }
}

export const SIGNATURE_HEIGHT = 82;
