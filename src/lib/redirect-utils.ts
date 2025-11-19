import { useRouter } from 'next/navigation';
import { usePathname, useSearchParams } from 'next/navigation';

export const getBasePath = (path: string): string => {
  // Remove locale prefix if present
  const pathWithoutLocale = path.replace(/^\/(es-CO|en)/, '');
  // Remove leading/trailing slashes
  return pathWithoutLocale.replace(/^\/+|\/+$/g, '');
};

export const getLocalizedPath = (path: string, locale: string = 'es-CO'): string => {
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return `/${locale}/${cleanPath}`;
};

// List of valid paths in the application
const VALID_PATHS = [
  '/',
  '/chat'
];

export const useAuthRedirect = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const isPathValid = (path: string): boolean => {
    // Remove query parameters for validation
    const basePath = path.split('?')[0];
    
    // Check if it's a valid path or a path with locale prefix
    return VALID_PATHS.some(validPath => 
      basePath === validPath || 
      basePath.startsWith('/es-CO') || 
      basePath.startsWith('/en')
    );
  };
  
  const redirectTo = (path: string, options: { replace?: boolean } = {}) => {
    // Sanitize the path to ensure it's a valid local path
    let cleanPath = path;
    
    // If path is a full URL, extract just the pathname and query params
    try {
      const url = new URL(path, window.location.origin);
      cleanPath = url.pathname + url.search;
    } catch (e) {
      // If it's not a valid URL, use as is
    }
    
    // Ensure the path is properly formatted
    const basePath = getBasePath(cleanPath);
    const targetPath = getLocalizedPath(basePath);
    
    // Validate the path and fallback to chat if invalid
    const finalPath = isPathValid(targetPath) ? targetPath : '/es-CO/chat';
    
    if (options.replace) {
      router.replace(finalPath);
    } else {
      router.push(finalPath);
    }
  };
  
  const getLoginUrl = () => {
    // Always redirect to chat since login is disabled
    return '/es-CO/chat';
  };
  
  return { redirectTo, getLoginUrl };
};

export const normalizePath = (path: string): string => {
  // Ensure the path starts with a slash and doesn't have double slashes
  return `/${path}`.replace(/\/+/g, '/');
};

// List of valid chat paths
export const CHAT_PATHS = [
  '/chat',
  '/es-CO/chat',
  '/en/chat'
];

// List of valid login paths (empty since login is disabled)
export const LOGIN_PATHS = [];

/**
 * Finds the best matching path from a list of valid paths
 * @param targetPath The path to match against
 * @param validPaths Array of valid paths to choose from
 * @returns The best matching path
 */
export const getBestMatchingPath = (targetPath: string, validPaths: string[]): string => {
  if (!targetPath || !validPaths?.length) {
    return validPaths[0] || '/';
  }

  // Remove leading/trailing slashes for consistent comparison
  const cleanTarget = targetPath.replace(/^\/+|\/+$/g, '');
  
  // 1. Try exact match first
  const exactMatch = validPaths.find(path => 
    path.replace(/^\/+|\/+$/g, '') === cleanTarget
  );
  if (exactMatch) return exactMatch;

  // 2. Try matching just the path part (without locale)
  const pathWithoutLocale = cleanTarget.replace(/^(es-CO|en)\/?/i, '');
  const pathMatch = validPaths.find(path => 
    path.endsWith(`/${pathWithoutLocale}`) || 
    path === pathWithoutLocale
  );
  if (pathMatch) return pathMatch;

  // 3. Try matching just the last segment of the path
  const lastSegment = cleanTarget.split('/').pop() || '';
  if (lastSegment) {
    const segmentMatch = validPaths.find(path => 
      path.endsWith(`/${lastSegment}`)
    );
    if (segmentMatch) return segmentMatch;
  }

  // 4. Default to first valid path or root
  return validPaths[0] || '/';
};