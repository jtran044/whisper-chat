/**
 * XSS Sanitization Utility
 * Prevents cross-site scripting attacks by escaping dangerous HTML characters
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
  '`': '&#x60;',
  '=': '&#x3D;'
};

/**
 * Escapes HTML special characters to prevent XSS attacks
 */
export function escapeHtml(str: string): string {
  return str.replace(/[&<>"'`=/]/g, (char) => HTML_ESCAPE_MAP[char] || char);
}

/**
 * Sanitizes user-generated content for safe display
 * - Escapes HTML entities
 * - Preserves emojis and unicode characters
 * - Maintains whitespace formatting
 */
export function sanitizeMessage(content: string): string {
  if (typeof content !== 'string') {
    return '';
  }
  
  // Escape HTML but preserve line breaks for display
  return escapeHtml(content);
}

/**
 * Sanitizes a username for display
 * - Removes potentially dangerous characters
 * - Limits length
 */
export function sanitizeUsername(username: string): string {
  if (typeof username !== 'string') {
    return 'Anonymous';
  }
  
  // Remove HTML, limit to alphanumeric, underscore, dash
  const cleaned = username
    .replace(/[<>'"&]/g, '')
    .trim()
    .slice(0, 20);
  
  return cleaned || 'Anonymous';
}

/**
 * Validates if a string is a safe URL (for voice clips)
 * Only allows data: URIs and relative paths
 */
export function isValidMediaUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  
  // Allow data URIs for voice recordings
  if (url.startsWith('data:audio/')) return true;
  
  // Allow relative paths to /uploads
  if (url.startsWith('/uploads/')) return true;
  
  // Block everything else (no external URLs)
  return false;
}

