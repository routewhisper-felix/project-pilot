import { StackHandler } from "@stackframe/stack";
import { stackServerApp } from "@/stack";

export const runtime = 'nodejs';

const handlers = StackHandler({ app: stackServerApp });

export async function GET(req: Request, ctx: any) {
  try {
    const cookieHeader = req.headers.get('cookie') || '';
    const hasStackCookie = /stack/i.test(cookieHeader);
    const hasXStackAuthHeader = !!req.headers.get('x-stack-auth');
    console.log('[handler] GET /handler/[...stack]: incoming', {
      hasCookieHeader: cookieHeader.length > 0,
      hasStackCookie,
      hasXStackAuthHeader,
      url: req.url,
    });
    const res = await handlers.GET(req as any, ctx as any);
    console.log('[handler] GET /handler/[...stack]: completed', { status: (res as any)?.status });
    return res as any;
  } catch (error) {
    console.error('[handler] GET /handler/[...stack]: error', error);
    throw error;
  }
}

export async function POST(req: Request, ctx: any) {
  try {
    const cookieHeader = req.headers.get('cookie') || '';
    const hasStackCookie = /stack/i.test(cookieHeader);
    const hasXStackAuthHeader = !!req.headers.get('x-stack-auth');
    console.log('[handler] POST /handler/[...stack]: incoming', {
      hasCookieHeader: cookieHeader.length > 0,
      hasStackCookie,
      hasXStackAuthHeader,
      url: req.url,
    });
    const res = await handlers.POST(req as any, ctx as any);
    console.log('[handler] POST /handler/[...stack]: completed', { status: (res as any)?.status });
    return res as any;
  } catch (error) {
    console.error('[handler] POST /handler/[...stack]: error', error);
    throw error;
  }
}


