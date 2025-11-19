'use client';

import { SessionProvider } from 'next-auth/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';

// Client-side only provider for authentication
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      {children}
    </SessionProvider>
  );
}

// Client-side only provider for internationalization
interface IntlProviderProps {
  children: ReactNode;
  locale: string;
  messages: Record<string, any> | null | undefined;
}

export function IntlProvider({ children, locale, messages }: IntlProviderProps) {
  return (
    <NextIntlClientProvider 
      locale={locale} 
      messages={messages}
      onError={(error) => {
        // Suppress missing translation messages in development
        if (process.env.NODE_ENV === 'development') {
          console.warn(error);
        }
      }}
    >
      {children}
    </NextIntlClientProvider>
  );
}