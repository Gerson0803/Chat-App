import { readFileSync } from 'fs';
import { join } from 'path';

export function loadMessages(locale: string): Record<string, any> | null {
  try {
    const messagesPath = join(process.cwd(), 'messages', `${locale}.json`);
    const fileContent = readFileSync(messagesPath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error(`Failed to load messages for ${locale}:`, error);
    return null;
  }
}
