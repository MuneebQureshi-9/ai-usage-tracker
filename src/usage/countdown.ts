/**
 * Breakdown of remaining time.
 */
export interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
  expired: boolean;
}

/**
 * Calculates the time remaining until a specified reset timestamp.
 * 
 * @param resetAt - Unix timestamp (in milliseconds) when the reset occurs
 * @param now - Optional current timestamp (defaults to Date.now())
 * @returns Breakdown of days, hours, minutes, seconds remaining
 */
export function getTimeRemaining(resetAt: number, now: number = Date.now()): TimeRemaining {
  const total = resetAt - now;
  const expired = total <= 0;

  if (expired) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0, expired: true };
  }

  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));

  return { days, hours, minutes, seconds, total, expired };
}

/**
 * Formats a reset timestamp into a human-readable string.
 * 
 * @param resetAt - Unix timestamp (in milliseconds) when the reset occurs
 * @param now - Optional current timestamp
 * @returns Formatted string (e.g., "resets in 4h 43m")
 */
export function formatCountdown(resetAt: number, now: number = Date.now()): string {
  const { days, hours, minutes, seconds, expired } = getTimeRemaining(resetAt, now);

  if (expired) {
    return 'resetting now...';
  }

  if (days > 0) {
    return `resets in ${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `resets in ${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `resets in ${minutes}m`;
  }
  return `resets in ${seconds}s`;
}

/**
 * Interface for the countdown manager.
 */
export interface CountdownManager {
  /** Starts the countdown */
  start: (resetAt: number, onTick: (formatted: string) => void) => void;
  /** Stops the countdown */
  stop: () => void;
  /** Checks if the countdown is running */
  isRunning: () => boolean;
}

/**
 * Creates a manager to handle interval-based countdown updates.
 * Adjusts tick frequency based on time remaining and visibility state.
 * 
 * @returns A countdown manager instance
 */
export function createCountdownManager(): CountdownManager {
  let intervalId: number | null = null;
  let currentResetAt: number = 0;
  let currentOnTick: ((formatted: string) => void) | null = null;
  let running = false;
  let currentDelay = 1000;

  const tick = () => {
    if (!running || !currentOnTick) return;

    // Calculate time remaining to determine next tick interval
    const { total, expired } = getTimeRemaining(currentResetAt);
    
    currentOnTick(formatCountdown(currentResetAt));

    if (expired) {
      stop();
      return;
    }

    // Adjust interval based on time remaining
    // If < 5 minutes left, update every second, else every 60 seconds
    const newDelay = total < 5 * 60 * 1000 ? 1000 : 60000;
    
    if (newDelay !== currentDelay) {
      currentDelay = newDelay;
      scheduleNextTick();
    }
  };

  const scheduleNextTick = () => {
    if (intervalId !== null) {
      clearInterval(intervalId);
    }
    // Only schedule if page is visible
    if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') {
      intervalId = window.setInterval(tick, currentDelay);
    }
  };

  const handleVisibilityChange = () => {
    if (!running) return;

    if (document.visibilityState === 'hidden') {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    } else {
      tick(); // Immediate update on visibility return
      scheduleNextTick();
    }
  };

  const start = (resetAt: number, onTick: (formatted: string) => void) => {
    stop();
    currentResetAt = resetAt;
    currentOnTick = onTick;
    running = true;
    
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    
    tick(); // Initial call
    scheduleNextTick();
  };

  const stop = () => {
    running = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    currentOnTick = null;
  };

  const isRunning = () => running;

  return {
    start,
    stop,
    isRunning,
  };
}
