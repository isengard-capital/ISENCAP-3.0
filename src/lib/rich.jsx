import { Fragment } from 'react';

/**
 * Tiny formatter for copy in content.js:
 *   *text*   → <em>   (italic accent)
 *   **text** → <strong>
 *   \n       → <br />
 */
export function rich(text) {
  if (text == null) return null;
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    const lines = part.split('\n');
    return lines.map((line, j) => (
      <Fragment key={`${i}-${j}`}>
        {line}
        {j < lines.length - 1 && <br />}
      </Fragment>
    ));
  });
}

/**
 * Multi-paragraph copy. A BLANK LINE in content.js starts a new paragraph.
 * Returns one <p> per paragraph, every one carrying the same className.
 */
export function paras(text, className) {
  if (text == null) return null;
  const blocks = String(text)
    .split(/\n\s*\n/)
    .map((block) => block.replace(/\n[ \t]+/g, '\n').trim())
    .filter(Boolean);

  return blocks.map((block, i) => (
    <p className={className} key={i}>
      {rich(block)}
    </p>
  ));
}

/** Plain text of a *rich* string — for aria-labels and splitting. */
export function plain(text) {
  return String(text ?? '').replace(/\*\*?([^*]+)\*\*?/g, '$1');
}

/**
 * Splits rich copy into words, keeping which ones are *accented* — used by the
 * headline reveals so each word can rise on its own.
 *   'Focused on the *overlooked.*' → [{w:'Focused'},{w:'on'},{w:'the'},{w:'overlooked.', em:true}]
 */
export function words(text) {
  const out = [];
  String(text ?? '')
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .forEach((chunk) => {
      const em = chunk.startsWith('*') && chunk.endsWith('*') && chunk.length > 2;
      const body = em ? chunk.slice(1, -1) : chunk;
      body
        .split(/\s+/)
        .filter(Boolean)
        .forEach((w) => out.push({ w, em }));
    });
  return out;
}
