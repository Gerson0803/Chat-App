import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { IntlProvider } from '@/providers';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      [elemName: string]: any;
    }
  }
}

// Importar mensajes para el servidor
export async function generateMetadata({ params: { locale } }: { params: { locale: string } }) {
  // Validar el locale
  const locales = ['es-CO', 'en-US', 'es-ES'];
  if (!locales.includes(locale)) notFound();

  return {
    title: 'Chat App',
    description: 'Internationalized chat application',
  };
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  // Validar el locale
  const locales = ['es-CO', 'en-US', 'es-ES'];
  if (!locales.includes(locale)) notFound();

  // Load messages using our utility function
  let messages = {};
  try {
    const { loadMessages } = require('@/../i18n-utils');
    messages = loadMessages(locale) || loadMessages('es-CO') || {};
  } catch (error) {
    console.error('Error loading messages:', error);
  }

  return (
    <html lang={locale}>
      <body>
        <IntlProvider locale={locale} messages={messages}>
          {children}
        </IntlProvider>
      </body>
    </html>
  );
}