import fs from 'fs/promises';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';

export async function parseResume(filePath: string, mimeType?: string) {
  const data = await fs.readFile(filePath);

  if (mimeType === 'application/pdf' || filePath.toLowerCase().endsWith('.pdf')) {
    const parsed = await pdf(data);
    return parsed.text;
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    filePath.toLowerCase().endsWith('.docx') ||
    filePath.toLowerCase().endsWith('.doc')
  ) {
    const result = await mammoth.extractRawText({ buffer: data });
    return result.value;
  }

  // fallback to utf-8 text
  return data.toString('utf8');
}
