import { useEffect, useRef, useState } from "react";
import { health } from "../api";

export function useBackendStatus(pollMs = 4000) {
  const [online, setOnline] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [latencyMs, setLatencyMs] = useState(null);
  const timer = useRef(null);

  async function check() {
    const start = performance.now();
    try {
      const h = await health();
      setOnline(true);
      setModelReady(Boolean(h?.ml?.modelReady));
      setLatencyMs(Math.max(0, Math.round(performance.now() - start)));
    } catch {
      setOnline(false);
      setModelReady(false);
      setLatencyMs(null);
    }
  }

  useEffect(() => {
    check();
    timer.current = setInterval(check, pollMs);
    return () => clearInterval(timer.current);
  }, [pollMs]);

  return { online, modelReady, latencyMs, refresh: check };
}
