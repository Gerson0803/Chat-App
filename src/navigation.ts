// Configuration for next-intl
export const routing = {
  locales: ['es-CO', 'en-US', 'es-ES'],
  defaultLocale: 'es-CO'
} as const;

export type Locale = (typeof routing)['locales'][number];

export const { locales } = routing;