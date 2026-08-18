import { VisualState } from '../types';

/**
 * Basic clamp utility to restrict a value between a minimum and maximum.
 * 
 * @param value - The value to clamp
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns The clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Calculates a percentage clamped between 0 and 100.
 * Handles division by zero gracefully by returning 0.
 * 
 * @param used - The amount used
 * @param limit - The maximum limit
 * @returns The percentage value from 0 to 100
 */
export function calculatePercentage(used: number, limit: number): number {
  if (limit <= 0 || isNaN(limit) || isNaN(used)) {
    return 0;
  }
  const percentage = (used / limit) * 100;
  return clamp(percentage, 0, 100);
}

/**
 * Determines the visual state category based on a percentage.
 * 
 * @param percentage - The usage percentage (0-100)
 * @returns The appropriate visual state string
 */
export function getVisualState(percentage: number): VisualState {
  if (isNaN(percentage) || percentage < 0) {
    return 'unknown';
  }
  if (percentage >= 100) {
    return 'exhausted';
  }
  if (percentage >= 90) {
    return 'critical';
  }
  if (percentage >= 70) {
    return 'warning';
  }
  return 'normal';
}

/**
 * Formats a percentage value to a standard string representation.
 * 
 * @param value - The percentage value to format
 * @returns A formatted string like "22.8%"
 */
export function formatPercentage(value: number): string {
  if (isNaN(value)) {
    return '0.0%';
  }
  return `${value.toFixed(1)}%`;
}

/**
 * Formats a raw token count into a more readable string.
 * 
 * @param tokens - The number of tokens
 * @param isExact - Whether the token count is exact (true) or estimated (false)
 * @returns Formatted string (e.g., "~12.4k" or "128k")
 */
export function formatTokenCount(tokens: number, isExact: boolean = false): string {
  if (isNaN(tokens) || tokens <= 0) {
    return isExact ? '0' : '~0';
  }
  
  let formatted = '';
  if (tokens >= 1_000_000) {
    formatted = `${(tokens / 1_000_000).toFixed(1)}m`;
  } else if (tokens >= 1_000) {
    formatted = `${(tokens / 1_000).toFixed(1)}k`;
  } else {
    formatted = `${Math.floor(tokens)}`;
  }
  
  // Remove .0 if it exists
  formatted = formatted.replace('.0', '');
  
  return isExact ? formatted : `~${formatted}`;
}
