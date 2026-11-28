import { LOGO_PATH } from './brandLogoPath';
import './BrandLogo.css';

/* ──────────────────────────────────────────────────────────────────────────
   BrandLogo — the Isengard Capital tower, frame and wordmark as crisp vector
   shapes in `currentColor` (so it is ink on the light chapters and mist on
   the dark ones, with no second file).

   THE WATERCOLOUR BRUSHSTROKE is optional. Copy the current site's
   src/assets/brand/isengard-brush.webp into this project's
   src/assets/brand/ and it appears behind the tower automatically; without
   it the vector mark stands on its own (the build never breaks over it).
   ────────────────────────────────────────────────────────────────────────── */

const brushes = import.meta.glob('../assets/brand/isengard-brush.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const BRUSH = Object.values(brushes)[0] || null;

const PARTS = LOGO_PATH.split(/\s+(?=M)/).map((d) => {
  const [, x, y] = d.match(/^M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/) || [];
  return { d, x: Number(x), y: Number(y) };
});
const isFrame = (p) => Math.abs(p.x - 62) < 1 && Math.abs(p.y - 526) < 1;

export const TOWER = PARTS.filter((p) => p.y > 1000).map((p) => p.d).join(' ');
export const FRAME = PARTS.filter(isFrame).map((p) => p.d).join(' ');
export const LETTERS = PARTS.filter((p) => p.y < 400 && !isFrame(p) && p.x > 100).map((p) => p.d).join(' ');

/** The potrace units → the 349 × 229 viewBox. */
export const LOGO_TRANSFORM = 'matrix(0.125 0 0 -0.125 0 229)';

export default function BrandLogo({ className = '', title = 'Isengard Capital', decorative = false, brush = true }) {
  return (
    <svg
      className={`brand${className ? ` ${className}` : ''}`}
      viewBox="0 0 349 229"
      xmlns="http://www.w3.org/2000/svg"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative ? 'true' : undefined}
      focusable="false"
    >
      {!decorative && <title>{title}</title>}
      {brush && BRUSH && (
        <image className="brand__brush" href={BRUSH} x="0" y="0" width="349" height="229" preserveAspectRatio="none" />
      )}
      <g className="brand__mark" transform={LOGO_TRANSFORM}>
        <path d={TOWER} />
        <path d={FRAME} />
        <path d={LETTERS} />
      </g>
    </svg>
  );
}
