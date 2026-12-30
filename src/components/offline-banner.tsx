"use client";

import { useSyncExternalStore } from "react";

const sub = (cb: () => void) => {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
};

export function OfflineBanner() {
  const online = useSyncExternalStore(
    sub,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] bg-yellow-400 px-4 py-2 text-center text-sm font-semibold text-black"
    >
      You are offline. Changes will not be saved until you reconnect.
    </div>
  );
}
