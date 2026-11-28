# Isengard Capital — alternative website, version 3

The same website as isengardcap.com — same copy, same data, same entry gate,
same investor sign-in, factsheet portal, admin console and performance editor,
talking to the same API — styled after **prichard.hu** and set in
**Avenir Next LT Pro**, the typeface of the current site.

## The look (after prichard.hu)

- **A night sky behind every page** — deep navy `#020617`, a slow field of
  stars at different depths that twinkle and slide past as you scroll, the
  odd shooting star, and soft glows of blue, violet and cyan.
- **Gradient words** — the accented words in `content.js` (`*like this*`)
  shimmer in cyan → violet → cyan.
- **Glass pill navigation** in the middle of the header, with the section you
  are reading underlined; "Investor login ↗" and a two-line menu button on
  the right. The menu opens over a blurred page: contact, investor login and
  the jurisdiction switch on the left, the sections in large type on the
  right.
- **Pill buttons** with a flowing blue → cyan gradient and a letter-roll on
  hover; a cyan ring-and-dot cursor.
- **Two-line uppercase section titles** — "INVESTMENT / PROCESS", the second
  line in the gradient — with the section's own title and intro beneath.
- **Preloader** — three streaks of light meet in the middle and the Isengard
  tower lights up.

| Section | What happens |
| --- | --- |
| Hero | Headline low on the left, its words rising in; the flagship fund's glass card on the right; a "Scroll" cue. The hero rises and fades as you scroll. |
| About | A centred head, then a glowing card that grows as you scroll until it fills the screen (where prichard.hu plays its showreel): the firm's conviction, who we are, the two figures counting up and the badges. |
| Investment process | The head stays on the left while a tilted phone on the right scrolls through the seven stages — c.20,000 companies down to a portfolio of 15–30. |
| Strategy | The three pillars as cards in a row, like prichard.hu's "Featured details": the front one lit, its neighbours turned away. Arrows, drag/swipe, keyboard. |
| Risk management | Three glass cards with gradient instruments: the limit dials, liquidity bars under a ceiling, the quarterly diligence cycle. |
| The Fund | Head, badge and button on the left with the fund's seal turning slowly; the fund facts in a glass card on the right. |
| Performance | The same live figures and charts, on glass; the fund in cyan, the S&P 500 in violet, the Russell 2000 dashed. |
| Contact | One large glass card, as prichard.hu's "Have an exciting project?": the invitation on the left, the investor sign-in on the right. |

Phones and tablets get the same look in one column; the pinned scroll
stories become simple lists there and for visitors who ask for reduced
motion.

## ⚠ The font files — copy them in before you run it

The site uses **exactly the same `src/styles/fonts.css` as the current site**:
Avenir Next LT Pro, one family for everything, with no fallback on purpose
(Times New Roman means "the Avenir file did not load").

Copy this folder from the current project into this one:

```
<current project>/public/fonts/Avenir_Next_LT_Pro/   →   <this project>/public/fonts/Avenir_Next_LT_Pro/

    AvenirNextLTPro-Regular.ttf
    AvenirNextLTPro-It.ttf
    AvenirNextLTPro-Demi.ttf
    AvenirNextLTPro-DemiIt.ttf
    AvenirNextLTPro-Bold.ttf
    AvenirNextLTPro-Bold-It.ttf
```

The same licence note applies as on the current site (see the top of
`fonts.css`): fonts from Microsoft 365 / Office are licensed for desktop use;
serving them from a public website needs a Monotype web licence.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:5174  (the current site uses 5173, so both can run)
```

Like the current site, it reads the API address from `VITE_API_URL`
(see `.env.example`). Start the API as usual and the dev server proxies
`/api` to it.

## Deploy it as a second site (Render)

1. Push this folder to its own GitHub repository (with the font folder above
   in `public/fonts/`).
2. On Render: **New → Blueprint** and pick the repository. `render.yaml`
   creates a static site called `isencap-alt` (rename it if you like).
3. In the site's **Environment** settings, set `VITE_API_URL` to the same
   value the current site uses, then **redeploy** (the value is baked in at
   build time).
4. **Add the new address to the API's CORS allow-list** (for example
   `https://isencap-alt.onrender.com` or `https://alt.isengardcap.com`).
   Without this, sign-in and the live performance figures are refused by
   the browser; the rest of the site still works and the Performance section
   falls back to the built-in snapshot.
5. Optional: give it a sub-domain such as `alt.isengardcap.com`.

`vercel.json` is included as well (same rewrites as the current site) if you
prefer Vercel.

The site stays unlisted exactly like the current one: `index.html` carries the
`noindex` robots tag and both host configs send the matching `X-Robots-Tag`
header.

## Optional extras to copy from the current project

- `src/assets/brand/isengard-brush.webp` → the same path here. The
  watercolour brushstroke then appears behind the logo automatically. Without
  it the crisp vector logo is used on its own.
- `public/og-image.png` is referenced by absolute URL
  (`https://isengardcap.com/og-image.png`), so link previews keep working as
  long as the current site serves it.

## Editing the content

The content files are **the same files as the current site** and can be
copied across in either direction to keep both sites in step:

| File | What it holds |
| --- | --- |
| `src/content.js` | all website copy and settings (gate, hero, about, strategy, risk, fund, contact, disclaimer, footer) |
| `src/processContent.js` | the seven stages of the investment process |
| `src/sectionsContent.js` | section order, numbering and navigation |
| `src/performanceContent.js` | Performance section wording |
| `src/performanceSnapshot.json` | the figures shown when the API cannot be reached |
| `src/portalContent.js` | investor portal and admin console wording |

Words wrapped in `*asterisks*` in a title are set in the gradient. The two
uppercase lines over each section ("INVESTMENT / PROCESS") are set in the
section components (`lines={[…]}`), because the current site's content has
no such field.

Two typos in `content.js` were corrected earlier: "Industials" →
"Industrials", and a duplicate "Saas" was removed from the focus areas.

## What was kept exactly

- Entry gate: notice and Relevant Person confirmation with the full legal
  disclaimer reader → residency. Non-U.S. enters; U.S. persons see the
  restricted notice and are redirected to `gate.usRedirectUrl`. Remembered
  for the session (`gate.remember`). It can be reopened from the menu
  (Jurisdiction: Non-U.S. / U.S.) and the footer (Change jurisdiction).
- Investor sign-in with validation, caps-lock hint, show/hide password and the
  three-step password reset. Sessions last 24 hours and are confirmed with the
  API.
- Investor portal: factsheets by year with Open and Download. Administrators
  also get Publish a factsheet and Investor accounts.
- Performance section: live from `/api/performance`, cached, with the snapshot
  as a fallback. Administrators can open the editor from **Update figures**.
- Every API call, endpoint and storage key are unchanged, so both sites can run
  side by side against one API and share nothing but the server.

## Accessibility and performance

- Keyboard: skip link, visible focus, focus trapped in every dialog, Escape to
  close; the strategy cards answer the arrow keys.
- "Reduce motion": a brief preloader, no pinned scroll stories, a still sky,
  no cursor.
- The sky is a plain 2D canvas (no WebGL needed) that sleeps while the tab is
  hidden; no 3D library is bundled.

## Project map

```
src/
  App.jsx                    page flow: preloader → gate → site; portal overlay
  styles/fonts.css           Avenir Next LT Pro — the current site's file, unchanged
  styles/tokens.css          palette, type scale, spacing, motion
  styles/base.css            gradient words, buttons, letter roll, section heads, cursor
  components/Sky.jsx         the night sky: stars, shooting stars, glows
  components/Roll.jsx        the letter-roll text used in buttons and links
  components/SectionHead.jsx the two-line uppercase section titles
  components/*.jsx/.css      one file per section and overlay
```
