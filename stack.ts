import { StackClientApp, StackServerApp } from "@stackframe/stack";

function resolveBaseUrl() {
  const envBrowser = process.env.NEXT_PUBLIC_SITE_URL;
  if (envBrowser) return envBrowser;
  const vercel = process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}
const baseUrl = resolveBaseUrl();

if (typeof window === 'undefined') {
  console.log('[stack] baseUrl resolved (server)', {
    baseUrl,
    env: {
      NEXT_PUBLIC_SITE_URL: !!process.env.NEXT_PUBLIC_SITE_URL,
      VERCEL_URL: !!process.env.VERCEL_URL,
      PORT: process.env.PORT,
      NEXT_PUBLIC_STACK_PROJECT_ID: !!process.env.NEXT_PUBLIC_STACK_PROJECT_ID,
      NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY: !!process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY,
      STACK_SECRET_SERVER_KEY: !!process.env.STACK_SECRET_SERVER_KEY,
    },
  });
}

const stackUrls = {
  signIn: `${baseUrl}/handler/sign-in`,
  signUp: `${baseUrl}/handler/sign-up`,
  afterSignIn: `${baseUrl}/chat`,
  afterSignUp: `${baseUrl}/chat`,
  afterSignOut: `/`, // Relative URL to avoid "not trusted" error
  emailVerification: `${baseUrl}/handler/email-verification`,
  passwordReset: `${baseUrl}/handler/password-reset`,
  accountSettings: `${baseUrl}/handler/account-settings`,
  home: `/`, // Relative URL to avoid "not trusted" error
};

export const stackClientApp = new StackClientApp({
  projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID as string,
  publishableClientKey: process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY as string,
  tokenStore: "nextjs-cookie" as any,
  urls: stackUrls,
});

// Only instantiate server app on the server
export const stackServerApp = typeof window === 'undefined'
  ? new StackServerApp({
      projectId: process.env.NEXT_PUBLIC_STACK_PROJECT_ID as string,
      secretServerKey: process.env.STACK_SECRET_SERVER_KEY as string,
      publishableClientKey: process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY as string,
      tokenStore: "nextjs-cookie" as any,
      urls: stackUrls,
    })
  : null as any; // On client, this will be null but typed as StackServerApp for compatibility
