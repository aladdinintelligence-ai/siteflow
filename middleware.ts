import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Route permissions mapping
const ROUTE_PERMISSIONS: Record<string, string[]> = {
  '/manager': ['manager', 'director', 'ordering'],
  '/director': ['manager', 'director', 'ordering'],
  '/ordering': ['manager', 'director', 'ordering'],
  '/supplier': ['supplier', 'manager', 'director'],
  '/driver': ['driver', 'manager', 'director'],
  '/marshal': ['marshal', 'manager', 'director'],
  '/supervisor': ['marshal', 'manager', 'director'],
  '/analyst': ['analyst', 'manager', 'director'],
  '/discovery': ['manager', 'director'],
  '/profile': ['manager', 'director', 'ordering', 'supplier', 'driver', 'marshal', 'analyst'],
};

const ROLE_DEFAULT_PATHS: Record<string, string> = {
  manager: '/manager',
  director: '/manager',
  ordering: '/manager',
  supplier: '/supplier',
  driver: '/driver',
  marshal: '/marshal',
  analyst: '/analyst',
};

const JWT_SECRET = process.env.JWT_SECRET || 'siteflow_jwt_secret_dj_civil_2026';

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Cryptographic HMAC-SHA256 JWT verification for Edge Runtime
async function verifyJwt(token: string): Promise<any | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;
    const keyData = new TextEncoder().encode(JWT_SECRET);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToUint8Array(signatureB64);

    const isValid = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      signature.buffer as ArrayBuffer,
      data
    );
    if (!isValid) return null;

    const payloadBytes = base64UrlToUint8Array(payloadB64);
    const jsonPayload = new TextDecoder().decode(payloadBytes);
    const payload = JSON.parse(jsonPayload);

    // Enforce expiration if present
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Token-gated external supplier invite route is accessible without login
  if (pathname.startsWith('/supplier/invite/')) {
    return NextResponse.next();
  }

  const token = request.cookies.get('siteflow_jwt_token')?.value;
  const payload = token ? await verifyJwt(token) : null;

  // Redirect legacy /director and /ordering to unified /manager dashboard
  if (pathname === '/director' || pathname === '/ordering') {
    return NextResponse.redirect(new URL('/manager', request.url));
  }

  // 1. Root route: automatically redirect to authorized portal or login
  if (pathname === '/') {
    if (payload && payload.role) {
      const defaultPath = ROLE_DEFAULT_PATHS[payload.role] || '/manager';
      return NextResponse.redirect(new URL(defaultPath, request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // 2. If user is on /login
  if (pathname === '/login') {
    if (payload && payload.role && !request.nextUrl.searchParams.has('switch')) {
      const defaultPath = ROLE_DEFAULT_PATHS[payload.role] || '/manager';
      return NextResponse.redirect(new URL(defaultPath, request.url));
    }
    return NextResponse.next();
  }

  // 3. Check if route is protected
  const protectedRouteKey = Object.keys(ROUTE_PERMISSIONS).find(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (protectedRouteKey) {
    // If no valid signed session token exists, redirect to login
    if (!token || !payload) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    const allowedRoles = ROUTE_PERMISSIONS[protectedRouteKey];
    const userRole = payload.role as string;

    // Check if role is authorized
    if (!allowedRoles.includes(userRole)) {
      const authorizedPath = ROLE_DEFAULT_PATHS[userRole] || '/login';
      const redirectUrl = new URL(authorizedPath, request.url);
      redirectUrl.searchParams.set('denied', 'true');
      redirectUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/login',
    '/manager/:path*',
    '/director/:path*',
    '/ordering/:path*',
    '/supplier/:path*',
    '/driver/:path*',
    '/marshal/:path*',
    '/supervisor/:path*',
    '/analyst/:path*',
    '/discovery/:path*',
    '/profile/:path*',
  ],
};
