import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const origin = req.headers.get('origin');
  
  // Skip middleware for Next.js internal routes
  if (pathname.startsWith('/_next/') || pathname.startsWith('/__nextjs_')) {
    return NextResponse.next();
  }

  // Only apply CORS to API and health routes
  const needsCors = pathname.startsWith('/api/') || pathname === '/health';
  
  if (!needsCors) {
    return NextResponse.next();
  }

  const res = NextResponse.next();

  // Set CORS headers if origin is present (cross-origin request)
  if (origin) {
    const allowed = new Set<string>([
      'http://localhost:3000',
      'http://localhost:3001',
    ]);
    if (process.env.NEXT_PUBLIC_SITE_URL) {
      allowed.add(process.env.NEXT_PUBLIC_SITE_URL);
    }

    if (allowed.has(origin)) {
      res.headers.set('Access-Control-Allow-Origin', origin);
      res.headers.set('Access-Control-Allow-Credentials', 'true');
      res.headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, x-stack-auth');
    }
  }

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: res.headers });
  }

  return res;
}

export const config = {
  matcher: [
    '/api/:path*',
    '/health',
  ],
};


