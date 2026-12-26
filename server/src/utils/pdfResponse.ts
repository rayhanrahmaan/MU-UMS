import type { Response } from 'express';

export function sendPdf(res: Response, name: string, pdf: Buffer) {
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${name}.pdf"`,
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(pdf);
}
