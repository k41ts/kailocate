// ===========================
// Share Code Generator
// ===========================

/**
 * Generates a unique 6-character alphanumeric share code.
 * Uses uppercase letters and digits for easy readability.
 * Example: "K4L7X9"
 */
export function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  // Excluded: I, O, 0, 1 to avoid confusion
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
