import { getRequestConfig } from 'next-intl/server';
import { loadMessages } from '../i18n-utils';

export default getRequestConfig(async ({ locale }) => {
  // Load messages for the requested locale
  const messages = loadMessages(locale) || loadMessages('es-CO') || {};
  
  return {
    messages,
    timeZone: 'America/Bogota',
    onError: (error: any) => {
      if (error.code === 'MISSING_MESSAGE' && 'key' in error) {
        console.warn('Missing translation:', error.key);
      } else {
        console.error('Intl error:', error);
      }
    },
  };
});