import { Injectable } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';

@Injectable()
export class PdfParserService {
  async extractText(pdf: Buffer): Promise<string> {
    const parser = new PDFParse({ data: new Uint8Array(pdf) });

    try {
      const result = await parser.getText();
      return result.pages
        .map((page) => page.text.trim())
        .join('\n\n')
        .trim();
    } catch {
      throw new Error('Unable to extract text from this PDF.');
    } finally {
      await parser.destroy();
    }
  }
}
