export function traceStart(name: string, extra?: Record<string, unknown>) {
  const start = Date.now();
  return {
    end: (more?: Record<string, unknown>) => {
      const ms = Date.now() - start;
      console.log(`[trace] ${name}`, { ms, ...extra, ...more });
      return ms;
    },
  };
}


