import { NextResponse } from 'next/server';

function corsHeaders(origin: string | null) {
  // In dev, allow localhost:3000 and :3001. In prod, allow configured site URL.
  const allowed = new Set<string>();
  if (process.env.NEXT_PUBLIC_SITE_URL) allowed.add(process.env.NEXT_PUBLIC_SITE_URL);
  allowed.add('http://localhost:3000');
  allowed.add('http://localhost:3001');
  const allowOrigin = origin && allowed.has(origin) ? origin : 'http://localhost:3000';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Requested-With, x-stack-auth',
    'Access-Control-Allow-Credentials': 'true',
  };
}

export function OPTIONS(req: Request) {
  const origin = req.headers.get('origin');
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export function GET(req: Request) {
  const origin = req.headers.get('origin');
  return NextResponse.json({ status: 'ok' }, { status: 200, headers: corsHeaders(origin) });
}


