declare module 'next-intl' {
  export function useTranslations(namespace?: string): (key: string, values?: Record<string, any>) => string;
}

declare module 'next-intl/link' {
  import { LinkProps as NextLinkProps } from 'next/link';
  import { HTMLAttributes } from 'react';
  
  export interface LinkProps extends Omit<NextLinkProps, 'href' | 'as'>, Omit<HTMLAttributes<HTMLAnchorElement>, 'href'> {
    href: string | { pathname: string; query?: Record<string, any> };
    locale?: string | false;
  }
  
  export default function Link(props: LinkProps): JSX.Element;
}
