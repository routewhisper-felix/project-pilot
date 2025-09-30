export function traceStart(name: string, extra?: Record<string, unknown>) {
  const start = Date.now();
  return {
    end: (more?: Record<string, unknown>) => {
      const ms = Date.now() - start;
      const entry = { ts: new Date().toISOString(), name, ms, ...extra, ...more };
      console.log(`[trace]`, entry);
      return ms;
    },
  };
}


