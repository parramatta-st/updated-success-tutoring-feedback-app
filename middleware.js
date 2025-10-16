
import { NextResponse } from 'next/server';

export function middleware(req) {
  const url = req.nextUrl.clone();
  const { pathname } = url;

  // Always allow these paths
  const allowPrefixes = ['/login', '/api/', '/_next/', '/favicon', '/logo.svg', '/logo.png', '/styles.css'];
  const allowed = allowPrefixes.some((p) => pathname.startsWith(p));

  if (allowed) return NextResponse.next();

  const expected = hash(process.env.TUTOR_PASSWORD || '');
  const cookie = req.cookies.get('auth')?.value;
  if (!cookie || cookie !== expected) {
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};

function hash(s) {
  // inline tiny hash (non-crypto) for cookie match; ok for internal tool
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(h >>> 0);
}
