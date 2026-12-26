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
- The ViewGlass WhatsApp number `+98 903 690 0621` is configured (`data-whatsapp="989036900621"` on `<html>`): the hero button, the form, the gallery CTA and the contact block open `wa.me/989036900621`. Still add confirmed phone, Instagram, Telegram and email details; those were not supplied, so none have been fabricated.
- Replace the sample project titles and technical descriptions with verified project details. The three sample projects are explicitly marked as placeholders.
- Confirm which client logos and project locations may be published.

## Files

- `index.html`: page content, navigation and ViewGlass logo placements
- `styles.css`: tokens, layout, responsive rules and motion states
- `app.js`: Lenis smooth scrolling, GSAP/ScrollTrigger choreography, cursor previews and mobile navigation
- `scene.js`: Three.js refractive glass hero (ES module, import map in `index.html`)
- `assets/viewglass-logo.png`: transparent, optimized copy of the supplied ViewGlass logo

The inquiry form and every WhatsApp button read the destination from `data-whatsapp` on the opening `<html>` element (currently `989036900621`, country code, digits only). Change that one attribute to point them at a different number; if it is removed, the form keeps the visitor's text in place and explains that online delivery is not connected.

The hero carries three actions — «شروع یک پروژه», «واتساپ» and «گالری» — and «گالری» also sits in the header, the mobile menu and `/#gallery`. The gallery is a full-screen overlay (`#gallery` in `index.html`, styled at the end of `styles.css`, driven by the gallery block in `app.js`): an editorial mosaic of the seven photographs in `assets/` with a dark viewer (keyboard arrows, swipe, Escape, focus trap; Lenis is paused while it is open). Its captions and disclaimers state that the photographs are placeholders until real ViewGlass project photography replaces them.
