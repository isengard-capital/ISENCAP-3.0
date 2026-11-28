/* ──────────────────────────────────────────────────────────────────────────
   Roll — button and link text whose letters roll on hover: each letter
   slides up and its twin rises from below, one after another (base.css,
   .roll). Put `is-roll` on the button or link that holds it.

   Screen readers get the plain text once; the letters are decoration.
   ────────────────────────────────────────────────────────────────────────── */

export default function Roll({ text }) {
  const chars = [...String(text ?? '')];
  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span className="roll" aria-hidden="true">
        {chars.map((c, i) => (
          <span key={i} className="roll__c" data-c={c} style={{ '--i': i }}>
            {c}
          </span>
        ))}
      </span>
    </>
  );
}
