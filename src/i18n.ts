import { getRequestConfig } from 'next-intl/server';

// Can be imported from a shared config
const locales = ['es-CO', 'en-US', 'es-ES'];

export default getRequestConfig(async ({ locale }) => {
  // Instead of calling notFound() directly, we'll return a default locale
  // The middleware will handle redirecting invalid locales
  if (!locales.includes(locale as any)) {
    // Return default locale messages instead of calling notFound()
    return {
      messages: (await import(`../messages/es-CO.json`)).default,
      timeZone: 'America/Bogota',
      now: new Date()
    };
  }

  // Set timezone based on locale
  const timeZones: Record<string, string> = {
    'es-CO': 'America/Bogota',
    'en-US': 'America/New_York',
    'es-ES': 'Europe/Madrid'
  };

  return {
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: timeZones[locale] || 'UTC',
    now: new Date()
  };
});