# ViewGlass landing page

A responsive Persian RTL portfolio landing page for Arman Hassankhani / ViewGlass. The visual direction is an editorial architecture plate: warm paper, ink hairlines, an oversized Latin wordmark and precise Persian typography. Motion comes from GSAP + ScrollTrigger + Lenis, and the hero is a full-screen, pinned Three.js glass facade that the site frame opens behind.

## Run

Run `python -m http.server 4173 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:4173/`.

GSAP, ScrollTrigger, Lenis, Three.js and Google Fonts load from CDNs. Without them the page keeps its layout: the hero photograph shows instead of the WebGL scene, and `IntersectionObserver`-driven reveals replace the scroll animations.

## The hero scene

`scene.js` renders five (three on phones) low-iron glass panels with `MeshPhysicalMaterial` transmission in front of the hero photograph, lit by a `RoomEnvironment` so reflections read as glass. The facade is scaled to cover the entire viewport. Scrolling slides the panels apart while the camera dollies through them; the pointer adds a small parallax.

The hero is pinned for the length of that opening. Its overlay type and actions live inside the window and recede as it opens; the site header stays out of the hero and only slides in once the animation has finished.

It degrades in this order: no WebGL support, reduced-motion preference, or a lost GL context all fall back to the plain photograph. Set `prefers-reduced-motion: reduce` to bypass the canvas.

## Motion system

`app.js` drives: the loading counter, the hero entrance, the pinned hero opening (which also reveals the header), the marquee whose speed follows scroll velocity, word-by-word heading reveals, a pinned horizontal project rail on wide screens (>1080px), clip-path image reveals, cursor-following service previews, a drawn process line with step activation, magnetic action buttons and the scroll progress bar. Every effect is skipped when GSAP is unavailable or the user prefers reduced motion.

## Agent tooling

- `.agents/skills/` — `impeccable`, `ponytail` and `ui-ux-pro-max` installed via `npx skills add`; `skills-lock.json` records the sources.
- `.mcp.json` — the 21st.dev remote MCP (`https://21st.dev/api/mcp`). It reads `API_KEY_21ST` from the environment; create a key at https://21st.dev/mcp and export it before launching your agent. 21st's own skills are already available in this session.

## Before publishing

- Replace the locally stored AI-generated test photos in `assets/` with ViewGlass's real project photography and installation videos. These are illustrative mockups, not client projects.
- Replace the founder portrait placeholder with Arman Hassankhani's approved portrait.
- Add confirmed phone, WhatsApp, Instagram, Telegram and email details. Contact information was not supplied in the client brief, so no numbers or accounts have been fabricated.
- Replace the sample project titles and technical descriptions with verified project details. The three sample projects are explicitly marked as placeholders.
- Confirm which client logos and project locations may be published.

## Files

- `index.html`: page content, navigation and ViewGlass logo placements
- `styles.css`: tokens, layout, responsive rules and motion states
- `app.js`: Lenis smooth scrolling, GSAP/ScrollTrigger choreography, cursor previews and mobile navigation
- `scene.js`: Three.js refractive glass hero (ES module, import map in `index.html`)
- `assets/viewglass-logo.png`: transparent, optimized copy of the supplied ViewGlass logo

The inquiry form is wired to WhatsApp when a destination is configured. Add `data-whatsapp="98912XXXXXXX"` to the opening `<html>` element using the verified ViewGlass WhatsApp number (country code, digits only). Until then, the form clearly explains that online delivery is not connected.
