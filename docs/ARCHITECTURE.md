# Application Architecture

**Status:** Proposed implementation baseline for developer review. Existing approved requirements and design decisions remain authoritative. New technical choices in this document are proposals authorized for drafting, not permission to implement or alter previously approved documents.

## 1. Document Purpose

This document defines the proposed technical architecture and implementation approaches of the Conway's Game of Life project. It addresses the functional requirements of [SPECIFICATIONS.md](SPECIFICATIONS.md) and the corresponding approved [DESIGN.md](DESIGN.md), in accordance with DG-006. All implementation and subsequent architectural changes follow Section 5 of [WORKFLOW.md](WORKFLOW.md).

## 2. System Architecture

The application is a static, client-side multi-page application: two HTML documents, shared external CSS and JavaScript, and a same-origin JSON data file. A static HTTP server provides the files; no application backend, database server, build step, package manager, external framework or runtime library is required (TC-001, TC-002). Use HTTP locally, not `file://`, because module loading and Fetch require a suitable origin. Production should use HTTPS and a host capable of configuring CSP response headers (Section 12).

| Responsibility | Implementation |
|---|---|
| Structure | Semantic HTML; separate documents for FR-001 and FR-004; native links implement FR-003 and return navigation. |
| Presentation | External modular CSS using approved design tokens, Grid and Flexbox. |
| Domain logic | Reusable, DOM-independent Game of Life engine for FR-005 and the homepage illustration. |
| Interface management | Page-specific orchestration, shared header, DOM renderer and event handling. |
| Data management | Same-origin Fetch for pattern data and validated local storage for preferences. |

Each page owns its own state and lifecycle. The homepage and simulator reuse the same generation algorithm, not a shared mutable simulation. The simulation does not persist when navigating between pages; only the approved preferences persist. This satisfies NFR-003, NFR-004 and the scope in DESIGN.md Sections 3–5. See the decision records in [DECISIONS.md](DECISIONS.md).

## 3. File and Directory Structure

The following is the proposed target layout, not a claim that these files already exist. Create each source file when its roadmap task requires it. No empty scaffolding for speculative features.

```text
conways-game-of-life/
├── README.md
├── RULES.md                 # developer-authored; not supplied in this package
├── index.html
├── simulator.html
├── css/
│   ├── style.css             # :root tokens, base styles and shared layout
│   ├── components.css        # shared header, navigation, controls and motion
│   ├── home.css              # homepage-specific layouts and illustrations
│   └── simulator.css         # board, controls, indicators and responsive layout
├── js/
│   ├── header.js             # shared header behavior
│   ├── life.js               # pure cellular evolution and coordinate helpers
│   ├── home.js               # homepage demonstration lifecycle
│   ├── simulator.js          # simulator state, controls, scheduling and events
│   ├── board.js              # semantic board construction, rendering and focus
│   └── data.js               # patterns, validation and preference persistence
├── data/
│   └── patterns.json         # approved, verified coordinate patterns
└── docs/
    ├── SPECIFICATIONS.md
    ├── WORKFLOW.md
    ├── DESIGN.md
    ├── ARCHITECTURE.md
    ├── DECISIONS.md
    ├── ROADMAP.md
    ├── TESTING.md
    └── SECURITY.md
```

The course requires a root `CLAUDE.md` or `GEMINI.md` committed to Git, whereas the developer selected `RULES.md`. Do not create or rename the constitution on the developer's behalf; confirm the naming requirement or add the required named copy/entry point with developer approval before submission. See DECISIONS.md ADR-009 and ROADMAP.md TASK-001.

Use lowercase kebab-case for source filenames, HTML identifiers and CSS classes; camelCase for JS variables and functions; descriptive names and explicit imports. Keep documentation out of public deployment artifacts where feasible. No PDF is needed by an implementation agent: requirements are specified in the project documents. Git metadata is development-only.

## 4. HTML Architecture

Applies TC-003–TC-005, TC-019–TC-020 and A11Y-002–A11Y-004.

- Each page has a doctype, language, unique descriptive title, description metadata, viewport metadata, CSP meta element, header, labelled primary navigation and main landmark. Homepage alone has a footer. Use one clear page-level heading and ordered section headings. Include a skip link to main content.
- Duplicate the small shared header skeleton in both HTML files rather than fetching HTML fragments or building navigation in JS. Shared CSS and JS provide consistent behavior. Links work without JavaScript; identify the active page with `aria-current="page"`. A native button controls the description panel, with `aria-expanded` and `aria-controls`; the collapsed description is removed from the accessibility tree. Keep descriptions in the HTML or trusted text constants. Do not put buttons or links inside another interactive element.
- Homepage uses labelled section navigation with fragment links to its four content sections, a `figure`/`figcaption` for the gun, a list or meaningful articles for the four rules and a native link to the simulator. Footer includes references, author credit and repository link; incomplete references remain clearly marked non-clickable placeholders. The final factual copy must be static HTML, verified and approved (NFR-005).
- Simulator uses a labelled section for the board, a semantic table-based interactive grid (Section 9), a labelled controls region, native buttons, labelled range inputs and a definition list for statistics. Use a native select for predefined patterns; use a labelled radio group for Draw/Pan and native buttons for accessible directional panning. These additional controls are proposed ways to realize existing design functions, not new simulation features.
- No `div` elements, fake buttons, inline event handlers, inline/embedded CSS or JS. Use meaningful elements rather than treating semantic tags as generic wrappers. Use `span` only for justified inline text/state presentation. Decorative imagery is hidden from assistive technology when its equivalent text is already available.

## 5. CSS Architecture

Applies TC-006–TC-010 and DESIGN.md Sections 3, 4 and 6–9.

Load `style.css`, then `components.css`, then the relevant page stylesheet using external links. Define all approved palette and spacing tokens in `:root` in `style.css`; use additional semantic aliases for typography, animation duration and cell sizing only after their values are reviewed. Consume the exact approved names and values in DESIGN.md Section 7; do not create a competing palette. Convert reference sizes to relative units where appropriate without overriding user font-size preferences.

Use a light base layer (box sizing, typography, defaults, focus), shared component classes, then page layout styles. Prefer low-specificity class selectors and shallow nesting; use IDs for anchors and accessible associations, not styling. Scope page rules with meaningful classes; avoid `!important` and duplicated declarations. Keep responsive media queries near the component or page rules they modify.

Use CSS Grid for the homepage sidebar/content, introduction and rules; Flexbox for navigation and wrapping control groups. Use native table layout for the simulator board to preserve its semantics. Make the board's containing region scrollable where necessary instead of forcing microscopic cells or whole-page horizontal scrolling. Choose breakpoints when content no longer fits, not by device name. Preserve square cells via CSS, with a usable minimum size verified in TASK-032 of ROADMAP.md. The scrollable portion of the configured grid is not the same as the logical viewport/panning state.

Use CSS transitions for the header (300 ms) and description (200 ms), localized CSS animation for bounce/ripple and keyframes for the small glider's real generation sequence. Use classes/attributes for state, never JS-written style attributes. Use a non-clipping expansion approach that tolerates zoomed text; collapsed content must not retain focus. Reduced-motion rules suppress decorative effects and shorten transitions. No external font assets. Active navigation and living cells need non-color distinctions; use an active marker and an inset shape/mark for living cells, subject to visual approval.

## 6. JavaScript Architecture

Use native ES modules loaded from external files with `type="module"` (implicitly strict mode; TC-011). No bundler. Shared imports do not initialize page-specific UI. Only page entry modules initialize their page, after the parsed DOM is available. Explicitly guard optional elements and handle initialization failures without leaving misleading controls enabled.

| Module | Responsibility | Dependencies |
|---|---|---|
| `life.js` | Coordinate encoding/decoding, neighbor counting and next generation; no DOM, timers or storage. | None |
| `board.js` | Build a finite semantic grid; render visible cells and maintain accessible focus. | `life.js` coordinate helpers |
| `data.js` | Load and validate pattern JSON, load/save validated preferences. | None; validate with local helpers |
| `header.js` | Initialize shared navigation preview and expansion interactions. | None |
| `home.js` | Initialize header and bounded glider gun demonstration. | `header.js`, `life.js`, `data.js` |
| `simulator.js` | Own state, controls, scheduler, input and rendering coordination. | `header.js`, `life.js`, `board.js`, `data.js` |

Keep orchestration in page entry modules and use small named functions, explicit arguments and return values. Prefer simple objects and functions over class hierarchies or custom event buses. No global mutable simulation state. Module exports should be limited to functions required by callers. The implementation plan for each task documents the specific function contracts before code is written.

## 7. Simulation Engine

FR-005, NFR-006; DESIGN.md Sections 4.2 and 5.2.

### 7.1. Sparse universe

Represent living cells as a `Set` of canonical coordinate strings (`x,y`), with integer x increasing to the right and y increasing downwards. Dead cells are absent. Negative coordinates are valid. A string key is simple, deterministic and avoids collisions from array/object identity. A `Map` of coordinate keys to integer neighbor counts is created for each generation. Coordinates must be safe integers; do not silently wrap or clamp them. If a numeric or device resource limit is reached, pause and report the limitation rather than corrupt evolution.

### 7.2. Generation algorithm

For every living cell, enumerate its eight Moore-neighborhood offsets (all adjacent horizontal, vertical and diagonal neighbors, excluding itself). Increment the count for each neighbor in a fresh map. Iterate those candidate positions: a position is alive next generation if its count is three, or if its count is two and it was previously alive. All others are dead, including isolated live cells absent from the count map. Return a new Set and replace the old state only after the calculation completes. Never mutate the current generation during counting. An empty universe remains empty. No fixed or wrapped edges; the algorithm is independent of the viewport.

For L living cells, neighbor counting performs eight increments per cell and considers at most 8L distinct candidates; average work and auxiliary storage scale with population rather than the area of the coordinate bounding box, assuming ordinary hash collection behavior. Rendering is separate (Section 9). Test still lifes, oscillators, glider translation, negative coordinates, extinction and far-apart populations before connecting UI.

### 7.3. Homepage demonstration

Use the same engine with an independently loaded, verified Gosper glider gun pattern. A passive canvas inside a labelled figure is proposed for the illustration only; the simulator remains DOM-based. Draw a fixed finite window using native canvas operations, with static caption/alternative description and accessible Pause/Play. Replay a bounded sequence of authentic generations by restarting the demonstration at a documented cycle boundary (initial proposal: 180 generations at 5 per second). Do not present the restart as a Life generation. Stop when hidden or detached; start paused for reduced-motion users, and provide a pause control for continuously moving content. The illustration's finite display does not affect the simulator's universe. If loading or rendering fails, retain meaningful static text. Exact cycle/window values are adjustable at TASK-026.

## 8. State Management

The simulator owns one plain state object. Proposed fields:

| Field | Meaning |
|---|---|
| `liveCells` | Set of all living coordinates, including offscreen cells. |
| `generation` | Completed generation count; starts at zero. |
| `running` | Whether automatic advancement is enabled. |
| `speed` | Requested generations per second, integer 1–30; default 5. |
| `viewport` | Integer `originX`, `originY`, `columns`, `rows`; maps visible indexes to world coordinates. |
| `mode` | `draw` or `pan`; default `draw`. |

UI-only transient state (focus index, pointer gesture, pending timer and pattern-loading status) remains separate. Population derives from `liveCells.size`; do not maintain redundant counters. Defaults follow DESIGN.md Section 5.6; validated persisted speed and dimensions override defaults. A grid-size slider selects columns 20–120 in increments of 2 and rows equal to half the columns. Initial origin is (-30,-15) for the default 60×30 grid, or the equivalent centered origin for saved dimensions. Resize around the old center, rounding toward the smaller integer when necessary; panning changes only origin coordinates. Keep scroll position/focus valid after rebuilding; never remove live cells due to resize.

| Action | State transition |
|---|---|
| Run | If paused, set running and schedule one loop; repeated calls are no-ops. |
| Stop | Cancel scheduling, set paused, preserve generation and cells. |
| Next step | If paused, compute and commit exactly one generation; increment count. |
| Reset | Stop, replace live set with empty set, reset generation to zero; preserve viewport, speed and mode. |
| Speed change | Validate; update speed and reschedule if running, without extra generation. |
| Resize or pan | Update viewport only. |
| Draw | If paused and in Draw mode, toggle or paint world coordinates. |
| Place pattern | If paused, add validated coordinates at approved anchor; see Section 11. |

Use one `setTimeout` scheduling chain (delay 1000/speed ms) with a cancellable handle and running guard, not multiple intervals or catch-up bursts. Every completed tick computes, commits and renders once before scheduling another tick. Speed is a target, not a guarantee. Suspend scheduling when the document is hidden; preserve the user's run intent and resume when visible unless stopped/reset. No elapsed-time catch-up. Release timers on page exit. Handle errors by stopping and providing an accessible message; never mark uncomputed generations complete. Guard generation count and coordinate arithmetic against unsafe integer overflow.

## 9. DOM Rendering

TC-012–TC-015, SEC-001–SEC-004, A11Y-004–A11Y-009.

Use a native `table` with explicit accessible grid semantics (`role="grid"`, labelled description, `tr` rows, `td` gridcells) and one native button per cell. Use `aria-pressed` and descriptive coordinate names to expose living/dead state. Roving tabindex means one cell button participates in sequential keyboard navigation; arrow keys move within the grid, Space/Enter activate, Tab exits normally. Do not add thousands of tab stops. Confirm screen reader interoperability; revise markup with approval if needed. Use class names for visual state and a mark/shape for live cells in addition to color. Show board instructions for Draw/Pan, keyboard and scroll access.

Create the configured grid only on initialization or dimension change using `createElement`, `DocumentFragment` and `replaceChildren`; store cell button references in row-major order. Update only changed cell classes, `aria-pressed` and coordinate labels where coordinates change. Each render checks visible positions against the global Set; do not iterate offscreen DOM or rebuild the grid every generation. Maintain the same button identities on ordinary updates and pan; on resize restore focus to a valid cell if focus was inside the board. No unsafe HTML sinks. Render statistics with `textContent`; native disabled states reflect the state guards. Keep all UI derived from state. Avoid a live region announcing every tick; announce discrete user actions/errors and make continuously changing statistics readable on demand.

## 10. Event Management

Use delegated `click`, `input`/`change` and keyboard handlers on the appropriate stable header, control or board container. Resolve the target using `closest` and containment checks, and validate all dataset indexes. Use direct listeners for single controls or lifecycle events where delegation adds no benefit. Avoid one listener per cell.

- Header: handle native toggle activation; non-interactive header clicks toggle, but links/buttons do not. Pointer hover and focus preview destination descriptions; return to the current description when neither applies. Never replace navigation with scripted pseudo-links. Hide collapsed content accessibly.
- Simulator: native button/range/radio/select events invoke state transitions. Keyboard arrows navigate in Draw mode and pan in Pan mode; provide four labelled pan buttons as a non-drag pointer alternative. Tab leaves the grid. Space/Enter toggle through native activation; avoid duplicate keyboard/click toggles.
- Pointer events support mouse, pen and touch. Track one primary pointer; distinguish tap from drag with a small movement threshold (proposal: 6 CSS px). A tap toggles; a draw drag paints alive, filling intervening cells where necessary. A pan drag translates the origin in whole-cell increments; dragging the content right reveals cells to its left. Use pointer capture where suitable and derive cell hit positions from geometry or hit testing; captured event targets alone do not identify the cell beneath the pointer. Cancel cleanly on pointercancel/lost capture and suppress the extra click after a handled drag. Keyboard-generated clicks still work. Guard drawing during running and when mode is Pan. Do not disable page scrolling/zoom globally; keep gestures scoped to the board and provide a scrollable alternative and accessible pan controls.
- Resizing on range `change` (commit) avoids full DOM rebuilds at every input tick; update displayed pending dimensions on `input`. Speed responds on input. Save validated preferences after committed changes (Section 11).

## 11. Data Management

TC-016–TC-017, SEC-007–SEC-010; DESIGN.md Section 5.7.

### 11.1. Pattern catalog

Use `data/patterns.json` served from the same origin. Proposed schema: top-level object with `version` (integer 1) and `patterns` array; each entry has `id` (unique lowercase slug), `name` (bounded plain text) and `cells` (nonempty array of unique two-integer coordinate pairs, normalized to nonnegative offsets with minimum x and y zero). No HTML, executable content or external URLs. Initial proposed catalog: block, blinker, glider and Gosper glider gun. Verify coordinate fixtures against trustworthy references and record attribution before shipping; exact entries and placement need developer approval before TASK-024. The gun can be loaded from the same catalog for the homepage.

Fetch with a fixed same-origin relative URL resolved from the module, check HTTP success and parse JSON in a try/catch. Validate shape, version, array bounds, IDs, names and safe-integer coordinates; proposed catalog limits: 32 patterns, name length 80, 4096 cells per pattern, offsets 0–1024. Reject malformed entries/catalog rather than partially applying them. Do not allow data to dictate URLs or markup. On error display a plain-text status and disable unavailable pattern selection; core drawing and simulation still work.

Proposed placement: selecting a pattern and activating a labelled Place pattern button while paused adds its cells to the existing universe, centered on the current logical viewport; overlap is a union, no deletion or generation reset. Parts outside the visible viewport remain alive and can be revealed by panning. Validate translated coordinates before mutating state. This resolves the TBD in DESIGN.md Section 5.7.1 only after the developer approves it and the corresponding design wording.

### 11.2. Preferences

Use one namespaced localStorage key, `conway-life:preferences:v1`, with JSON object `{ version, speed, columns, rows }`; version is 1, speed and dimensions satisfy Section 8 (including 2:1 ratio). No personal, confidential, credential or simulation data. Catch storage access and parsing errors; fall back to defaults on invalid/unavailable storage, and keep the app functional if saving fails. Validate before use and before writing. Save only approved speed/dimensions after committed user changes; no storage writes per generation. Local storage is not encrypted or trusted. Do not clear unrelated origin keys. No accounts, tracking, remote persistence or cookies.

## 12. Security Architecture

Apply all SEC requirements and [SECURITY.md](SECURITY.md). Use safe DOM construction (`createElement`, `textContent`, `classList`, fixed safe attributes) and validate external/stored data before state changes. Do not use `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, the dynamic `Function` constructor, inline styles/scripts or inline handlers. Never convert fetched strings into markup, URLs, selector code or executable content. Use only known relative navigation/data URLs; external references and repository URL are approved static links.

Proposed CSP meta policy, placed early in the head before resource loads, for both HTML pages:

```text
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self';
connect-src 'self'; font-src 'none'; object-src 'none'; base-uri 'none';
form-action 'none'; frame-src 'none'; worker-src 'none';
```

No inline allowances or `unsafe-eval`. System fonts need no network fetch. A native canvas does not require an external image. Configure production HTTP `Content-Security-Policy` with equivalent directives plus `frame-ancestors 'none'` (not effective in a meta policy). Both policies apply together; verify actual headers and console behavior on deployment. If host cannot set headers, select a suitable host or obtain instructor guidance before claiming compliance; do not silently relax the policy. The course explicitly requires meta CSP and grades strict headers. No host/provider is assumed yet. Security testing is on the developer's own app or authorized local test copy only. Independent adversarial AI review and remediation are mandatory before submission (SEC-011–SEC-013).

## 13. Accessibility Architecture

A11Y-001 requires full applicable WCAG 2.1 AA, not just selected examples. Use native controls with visible labels, logical focus order, visible focus styles, descriptive page titles/headings, keyboard and touch alternatives, and appropriate roles/states. Keep meaningful content as static text for screen readers and crawlers. Verify actual contrast (normal text 4.5:1, large text 3:1, applicable non-text controls 3:1) and distinguish states without color alone. Do not claim compliance until tested.

Grid access follows Sections 9–10. Offer labelled directional pan controls for users who cannot drag, instructions for keyboard interaction, a status region for discrete operations and accessible descriptions for illustrations. Do not announce continuous generations automatically; users can inspect current values. Verify screen reader, keyboard, zoom/reflow, touch, reduced motion, focus restoration, and pause/stop for moving content. Keep non-board content reflowing without two-dimensional scrolling at narrow widths; the board may need a localized two-dimensional scroll region because its spatial arrangement is essential. Provide adequate touch targets for controls and test practical cell editing at minimum and maximum dimensions. Do not hide necessary controls at narrow widths. See [TESTING.md](TESTING.md) for planned evidence.

## 14. Performance Optimization

NFR-006: optimize correctness first, then measure. Sparse generation calculation scales with living population rather than coordinate span. Visible DOM updates scale with the configured grid (up to 7200 cells); reuse nodes, update only changed states, and batch structural work in fragments. Avoid synchronous layout reads inside cell update loops. Cache board geometry per gesture where safe and refresh after resize. Coalesce frequent pan events when needed, not generation steps. No duplicate timers, repeated fetches per tick or writes per tick. Stop demonstration work when hidden, and avoid unbounded demo accumulation via its documented replay cycle.

Profile default and maximum visible grids, dense and sparse populations, panning, resizing, 30 requested generations per second and prolonged runs on representative devices. Record actual achieved speed, responsiveness and memory observations; do not promise 30 fps/generations per second on all devices. If performance is insufficient, report measurements and propose a targeted change (e.g., better coordinate encoding or a revised DOM strategy) before adding complexity. Do not crop hidden cells, change rules, silently skip generations, or introduce libraries as an optimization. No worker, Canvas-based interactive grid, virtual DOM or alternative framework is part of this baseline.
