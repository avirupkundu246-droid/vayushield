/**
 * Strips HTML/script tags, control characters, and enforces a strict max length
 * before passing user-supplied strings to external APIs or UI renderers.
 */
export function sanitizeUserText(input, maxLength = 200) {
  if (typeof input !== 'string') return '';

  const withoutScriptBlocks = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ');
  const withoutHtmlTags = withoutScriptBlocks.replace(/<[^>]*>/g, '');
  const withoutControlChars = Array.from(withoutHtmlTags, (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : ch;
  }).join('');
  const normalized = withoutControlChars.replace(/\s+/g, ' ').trim();

  return normalized.slice(0, maxLength);
}
