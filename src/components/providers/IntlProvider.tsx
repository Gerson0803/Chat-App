'use client';

import { NextIntlClientProvider } from 'next-intl';
import { ReactNode } from 'react';

export default function IntlProvider({
  messages,
  locale,
  children,
}: {
  messages?: any;
  locale: string;
  children: ReactNode;
}) {
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={messages || {}}
      onError={(error) => {
        if (process.env.NODE_ENV === 'development') {
          console.error(error);
        }
      }}
      getMessageFallback={({ key }) => key}
    >
      {children}
    </NextIntlClientProvider>
  );
}