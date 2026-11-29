/**
 * Strips HTML/script tags and control characters, collapses whitespace,
 * and enforces a strict maximum character length before API or UI use.
 *
 * @param input - Raw user-provided text.
 * @param maxLength - Maximum allowed character length.
 * @returns Sanitized plain text string.
 */
export function sanitizeUserText(input: string, maxLength = 200): string {
  if (typeof input !== 'string') return '';

  const withoutScriptBlocks = input.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ' '
  );
  const withoutHtmlTags = withoutScriptBlocks.replace(/<[^>]*>/g, '');
  const withoutControlChars = Array.from(withoutHtmlTags, (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : ch;
  }).join('');
  const normalized = withoutControlChars.replace(/\s+/g, ' ').trim();

  return normalized.slice(0, maxLength);
}
