import { withAuth } from "next-auth/middleware";
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const locales = ['es-CO', 'en-US', 'es-ES'];
const defaultLocale = 'es-CO';

export default withAuth(
  function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    
    // Skip middleware for static files and API routes
    if (
      pathname.startsWith('/_next/') || 
      pathname.startsWith('/api/') ||
      pathname.startsWith('/favicon.ico') ||
      pathname.startsWith('/images/')
    ) {
      return NextResponse.next();
    }

    // Redirect root path to default locale login
    if (pathname === '/') {
      const url = request.nextUrl.clone();
      url.pathname = `/${defaultLocale}/login`;
      return NextResponse.redirect(url);
    }

    // Skip middleware for login page
    if (pathname.includes('/login')) {
      return NextResponse.next();
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    },
    pages: {
      signIn: '/es-CO/login',
    }
  }
);

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|images).*)',
  ],
};