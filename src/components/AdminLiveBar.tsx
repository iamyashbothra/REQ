import { useEffect, useState } from "react";

const PING_MS = 30_000;

interface PresenceData {
  live: number;
  newUsers: number;
}

/**
 * Admin-only live presence badge. Mounted exclusively inside Dojo when
 * `isAdminFreeUser(user.email)` is true — never shown on the public home page
 * or to other users.
 */
export default function AdminLiveBar() {
  const [data, setData] = useState<PresenceData>({ live: 0, newUsers: 0 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchCounts() {
      try {
        const res = await fetch("/api/presence", { credentials: "include", cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setVisible(false);
          return;
        }
        const json = (await res.json()) as PresenceData;
        if (!cancelled) {
          setData(json);
          setVisible(true);
        }
      } catch {
        if (!cancelled) setVisible(false);
      }
    }

    void fetchCounts();
    const interval = window.setInterval(() => {
      void fetchCounts();
    }, PING_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  if (!visible) return null;

  return (
    <aside
      aria-label="Admin account activity"
      className="fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-3 rounded-full border border-rule bg-sheet/95 px-3.5 py-2 shadow-lg backdrop-blur-md sm:right-6 sm:bottom-5 sm:gap-3.5 sm:px-4"
    >
      <div className="flex items-center gap-2">
        <span className="relative flex size-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3d9e6a] opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-[#3d9e6a]" />
        </span>
        <span className="font-mono text-xs font-semibold text-ink">
          {data.live.toLocaleString()} <span className="font-normal text-muted">live now</span>
        </span>
      </div>

      <span className="h-3.5 w-px bg-rule" aria-hidden="true" />

      <div className="flex items-center gap-1.5">
        <svg
          aria-hidden="true"
          width={12}
          height={12}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-muted"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span title="Accounts created in the last 24 hours" className="font-mono text-xs font-semibold text-ink">
          {data.newUsers.toLocaleString()} <span className="font-normal text-muted">new · 24h</span>
        </span>
      </div>
    </aside>
  );
}
