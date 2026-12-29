import { useEffect } from "react";
import { pingPresence } from "./api";

const PING_MS = 30_000;

export function useAccountPresence(userId: string | undefined): void {
  useEffect(() => {
    if (!userId) return;
    let pending = false;
    let active = true;

    async function ping() {
      if (!active || pending || document.visibilityState !== "visible") return;
      pending = true;
      try {
        await pingPresence();
      } catch {
        // Retry on the next heartbeat.
      } finally {
        pending = false;
      }
    }

    void ping();
    const interval = window.setInterval(() => void ping(), PING_MS);
    const onVisibility = () => void ping();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [userId]);
}
