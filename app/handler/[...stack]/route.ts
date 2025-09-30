import { StackHandler } from "@stackframe/stack";
import { stackServerApp } from "@/stack";

export const runtime = 'nodejs';

export const { GET, POST } = StackHandler({ app: stackServerApp });


