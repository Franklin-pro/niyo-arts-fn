import { useSyncExternalStore } from "react";

let currentTime = Date.now();
const listeners = new Set<() => void>();
let interval: ReturnType<typeof setInterval> | null = null;

function getSnapshot() {
  return currentTime;
}

function getServerSnapshot() {
  return null;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  setTimeout(() => {
    currentTime = Date.now();
    listeners.forEach((notify) => notify());
  }, 0);

  if (!interval) {
    interval = setInterval(() => {
      currentTime = Date.now();
      listeners.forEach((notify) => notify());
    }, 60_000);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && interval) {
      clearInterval(interval);
      interval = null;
    }
  };
}

export function useCurrentTime() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
