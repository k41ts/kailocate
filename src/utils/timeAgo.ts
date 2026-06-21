// ===========================
// Time Ago Formatter
// ===========================

export interface TimeAgoResult {
  text: string;
  level: 'recent' | 'medium' | 'old' | 'veryOld';
}

/**
 * Converts a timestamp to a human-readable "time ago" string
 * with a severity level for color coding.
 *
 * Levels:
 * - recent: < 5 minutes (green)
 * - medium: < 30 minutes (yellow)
 * - old: < 2 hours (orange)
 * - veryOld: > 2 hours (red)
 */
export function getTimeAgo(timestamp: number): TimeAgoResult {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  let text: string;
  let level: TimeAgoResult['level'];

  if (diffSeconds < 60) {
    text = 'Baru saja';
    level = 'recent';
  } else if (diffMinutes < 5) {
    text = `${diffMinutes} menit lalu`;
    level = 'recent';
  } else if (diffMinutes < 30) {
    text = `${diffMinutes} menit lalu`;
    level = 'medium';
  } else if (diffMinutes < 60) {
    text = `${diffMinutes} menit lalu`;
    level = 'old';
  } else if (diffHours < 2) {
    text = `${diffHours} jam lalu`;
    level = 'old';
  } else if (diffHours < 24) {
    text = `${diffHours} jam lalu`;
    level = 'veryOld';
  } else if (diffDays === 1) {
    text = 'Kemarin';
    level = 'veryOld';
  } else {
    text = `${diffDays} hari lalu`;
    level = 'veryOld';
  }

  return { text, level };
}

/**
 * Formats a timestamp to a readable date/time string
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
