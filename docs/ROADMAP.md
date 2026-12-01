# Development Roadmap

**Status:** Proposed task sequence for developer review. No implementation has been verified or accepted. Review the new documentation and complete TASK-001 before authorizing code changes.

## 1. Operation and task conventions

This document implements DG-008–DG-014 of [SPECIFICATIONS.md](SPECIFICATIONS.md). Follow [WORKFLOW.md](WORKFLOW.md) Sections 3–7 for each task. [DESIGN.md](DESIGN.md) defines expected behavior; [ARCHITECTURE.md](ARCHITECTURE.md) supplies proposed technical approaches; [DECISIONS.md](DECISIONS.md) records their status. References below are to the defined requirements, sections or ADRs, not new requirements.

Each task has an ID `TASK-` followed by a three-digit sequential number. Status values: **Pending** (not authorized), **In progress** (explicitly authorized current task), **Blocked** (cannot continue until a documented issue is resolved), **Completed** (verified and explicitly accepted by developer). A dependency is a prior task that must be completed before starting the dependent task, unless the developer approves a revised sequence. Work one task at a time. Do not change statuses automatically; the developer manually updates this file. The tables' proposed file scopes are ceilings for task planning, not authorization to modify all listed files. Any extra files or changes require approval.

**Current authorized task:** None. Next proposed task: TASK-001. All tasks below are Pending. Record actual changes in Section 8 only after review; do not invent results. To save context, send only the current task, relevant document sections and source files to an agent, while retaining RULES.md and SPECIFICATIONS.md as mandatory context.

## 2. Foundation and shared interface

| ID | Task / scope | Depends on | Acceptance criteria | Status |
|---|---|---|---|---|
| TASK-001 | Review remaining documents; prepare repository and constitution | None | Developer approves or revises new drafts/ADRs; reviews pending design additions; root constitution authored by developer; Git initialized/verified; naming discrepancy in ADR-009 resolved or recorded for submission; approved docs placed in intended locations. No code. | Pending |
| TASK-002 | Establish static development environment and HTML shells (`index.html`, `simulator.html`) | TASK-001 | Local HTTP works; two valid semantic documents, language/title/viewport/description, skip links, landmarks, CSP meta per architecture; no divs/inline code; page-specific headers/footer scope. TC-001–TC-005, SEC-005. | Pending |
| TASK-003 | Define global CSS tokens and base styles (`css/style.css`) | TASK-002 | Approved palette/spacing, system fonts, low-specificity base and focus styles; both pages link stylesheet; no inline styles. TC-006–TC-010; DESIGN.md 6–7. | Pending |
| TASK-004 | Build shared semantic header navigation (both HTML files) | TASK-002, TASK-003 | Native bidirectional links, current-page marker, description placeholders and accessible toggle; default state matches each page. FR-003; DESIGN.md 3.3. | Pending |
| TASK-005 | Style shared header and navigation (`css/components.css`, both HTML files) | TASK-004 | Centered separated links, no shared nav fill, active accent, approved target dimensions, bottom-right chevron, visible focus and responsive-safe layout. DESIGN.md 3.3.1–3.3.3. | Pending |
| TASK-006 | Implement header toggle and preview (`js/header.js`, page entry modules, HTML) | TASK-005 | Click/tap non-interactive areas or toggle; navigation clicks unaffected; hover/focus previews and restoration; defaults restored on page navigation; keyboard and ARIA state work. TC-012–TC-014; DESIGN.md 3.3. | Pending |
| TASK-007 | Add and verify decorative header motion (`css/components.css`, related header markup) | TASK-006 | Subtle expansion/description timing, localized ripple/bounce, accurate CSS glider keyframes on approved targets, reduced-motion alternatives; no accessibility regressions. DESIGN.md 3.3.2–3.3.3, 8. | Pending |

## 3. Homepage structure and visual layout

| ID | Task / scope | Depends on | Acceptance criteria | Status |
|---|---|---|---|---|
| TASK-008 | Create four semantic homepage sections (`index.html`) | TASK-004 | Introduction, rules, significance, simulator access in approved order with unique anchors and clearly styled content placeholders; no unverified factual claims. FR-001–FR-003; DESIGN.md 4.1–4.5. | Pending |
| TASK-009 | Add section navigation and footer (`index.html`) | TASK-008 | Four valid fragment links, labelled navigation, references/credit/repository placeholders and no invented URLs; footer absent on simulator. DESIGN.md 3.4, 4.7. | Pending |
| TASK-010 | Style homepage layout (`css/home.css`, `index.html`) | TASK-003, TASK-009 | Desktop left navigation, introduction text/illustration side by side, dividing lines, compact content and footer; mobile stacking and nav above content. DESIGN.md 4, 9.3. | Pending |
| TASK-011 | Build four rule illustrations (`index.html`, `css/home.css`) | TASK-010 | 2×2 layout with illustration, rule name and explanation placeholder for each; diagrams correctly represent corresponding cell states and have meaningful accessible descriptions; one column when needed. FR-002; DESIGN.md 4.3. | Pending |

## 4. Core simulation and interactive board

| ID | Task / scope | Depends on | Acceptance criteria | Status |
|---|---|---|---|---|
| TASK-012 | Define coordinate helpers (`js/life.js`) | TASK-001 | Canonical safe-integer keys, negative coordinates supported, round-trip and invalid-coordinate checks; no DOM or timers. ADR-007; ARCHITECTURE.md 7.1. | Pending |
| TASK-013 | Implement pure generation calculation (`js/life.js`) | TASK-012 | Eight-neighbor Map counts, immutable input, correct simultaneous rules, no clipping/wrapping. Verify empty, isolated, block, blinker, glider and far/negative coordinates using TESTING.md cases. FR-005. | Pending |
| TASK-014 | Establish simulator state and transitions (`js/simulator.js`) | TASK-013 | Default state matches DESIGN.md 5.6; population derived; Next step and Reset transitions testable; no timer yet. View state separate. ARCHITECTURE.md 8. | Pending |
| TASK-015 | Add simulator semantic workspace (`simulator.html`) | TASK-004, TASK-014 | Labelled board region, four native buttons, speed/size ranges with labels, indicators, Draw/Pan and pattern controls as approved; no simulator footer; no fake controls. FR-004; DESIGN.md 5.1, 5.4–5.7. | Pending |
| TASK-016 | Build finite semantic board (`js/board.js`, `js/simulator.js`) | TASK-015 | Default 60×30 grid, correct world-coordinate mapping, labelled cells and cached references, safe DOM construction and one sequential tab stop. SEC-002–SEC-004; ARCHITECTURE.md 9. | Pending |
| TASK-017 | Style board and bottom control layout (`css/simulator.css`, `css/components.css`) | TASK-016 | Square cells with approved palette and non-color mark, compact statistics, controls below board, scroll region and visible focus. DESIGN.md 5.1, 7.4, 9.4. | Pending |
| TASK-018 | Connect cell rendering and single-step/reset controls (`js/board.js`, `js/simulator.js`) | TASK-017 | Delegated click toggles only in paused Draw; updates changed cells and indicators; Next step exactly one generation; Reset stops, clears even hidden cells and resets counter; node identities stable across generations. FR-005; TC-012–TC-014. | Pending |
| TASK-019 | Implement run/stop scheduler and speed (`js/simulator.js`) | TASK-018 | One cancellable timer, Run/Stop guards and disabled states, 1–30 requested generations/sec, no extra tick on speed changes, cleanup on hide/exit; no lost state on pause. DESIGN.md 5.3, 5.6. | Pending |
| TASK-020 | Implement viewport resize (`js/simulator.js`, `js/board.js`) | TASK-019 | Slider adjusts 20×10 through 120×60 centered viewport; preserve hidden cells and generation; rebuild only on committed dimension change; valid focus after resize. DESIGN.md 5.2, 5.6. | Pending |
| TASK-021 | Implement accessible panning (`js/simulator.js`, `js/board.js`, `simulator.html`) | TASK-020 | Directional controls and keyboard panning work while running/paused; pan changes origin only; hidden glider can be followed; no edge wrapping. DESIGN.md 5.2.1, 5.4. | Pending |
| TASK-022 | Implement pointer/touch gestures and modes (`js/simulator.js`, `js/board.js`, `css/simulator.css`) | TASK-021 | Tap toggles; drag paints alive in paused Draw; Pan drag changes viewport only; cancellation and click suppression correct; touch/scroll and keyboard alternatives work; no per-cell listeners. DESIGN.md 5.4. | Pending |
| TASK-023 | Verify simulator core and correct defects (relevant existing files) | TASK-022 | TESTING.md core, viewport and interaction cases pass; no hidden-cell clipping or duplicated timers; developer can explain state transitions. Record evidence and obtain approval before additional functionality. | Pending |

## 5. Data integration and homepage completion

| ID | Task / scope | Depends on | Acceptance criteria | Status |
|---|---|---|---|---|
| TASK-024 | Finalize pattern catalog and placement; implement Fetch (`data/patterns.json`, `js/data.js`, simulator controls) | TASK-023 | Approve exact pattern list and placement and update DESIGN.md 5.7.1 before implementation; verify coordinates and attribution; validate same-origin JSON and handle failures; no network dependency beyond app origin. TC-016, SEC-007. | Pending |
| TASK-025 | Persist validated preferences (`js/data.js`, `js/simulator.js`) | TASK-024 | Valid speed/dimensions restored; corrupt, unavailable or invalid storage falls back; no confidential or universe data, no per-tick writes. TC-017, SEC-009–SEC-010. | Pending |
| TASK-026 | Implement homepage glider gun (`js/home.js`, `index.html`, `css/home.css`) | TASK-013, TASK-024, TASK-010 | Reuse verified engine and gun seed in independent bounded replay; approve cycle/window and controls; pause/play and reduced motion work; no external animation; hidden page does not run unnecessarily. DESIGN.md 4.2; ARCHITECTURE.md 7.3. | Pending |
| TASK-027 | Research and approve homepage and header copy (documentation review; `index.html`, `simulator.html`, `js/header.js` if needed) | TASK-011, TASK-026 | Reliable primary/credible references for rules, significance and history; verify exact copy, diagrams and descriptions; developer approves wording before replacing placeholders. FR-002, NFR-005. | Pending |
| TASK-028 | Finalize footer and simulator CTA (`index.html`) | TASK-027 | Actual approved source URLs, author credit, real repository URL or approved alternative; no false placeholders in release; accessible native navigation. FR-003; DESIGN.md 3.4, 4.5. | Pending |

## 6. Verification and delivery

| ID | Task / scope | Depends on | Acceptance criteria | Status |
|---|---|---|---|---|
| TASK-029 | Validate markup, CSS and dependency compliance (both pages and source) | TASK-025, TASK-028 | Valid HTML, no divs/inline code, appropriate semantics, external modular styles, Grid/Flexbox, no dependencies; inspect tokens, contrast and active states. Record TESTING.md evidence. | Pending |
| TASK-030 | Keyboard and assistive technology verification (both pages) | TASK-029 | All controls, grid navigation, mode switching, panning, status, focus, skip links, dynamic state and reduced motion tested with keyboard and available screen reader; record failures and correct them. A11Y-001–A11Y-009. | Pending |
| TASK-031 | Functional and data regression (both pages) | TASK-029 | Repeat all core, header, content, Fetch, storage and failure cases in TESTING.md; verify actual results, not just expected behavior. DG-022–DG-024. | Pending |
| TASK-032 | Responsive and touch verification (both pages) | TASK-030, TASK-031 | Small/medium/desktop widths, 200% text resize and 400% zoom/reflow as applicable; no whole-page overflow; usable board scrolling/touch; dimensions and universe unaffected by layout changes. NFR-001, A11Y-010; DESIGN.md 9. | Pending |
| TASK-033 | Profile and refine performance (existing source) | TASK-032 | Record requested/achieved rate and responsiveness for representative default/max grid and populations, prolonged run, pan and resize; address measured bottlenecks without losing state/rules. NFR-006. | Pending |
| TASK-034 | Independent adversarial AI security audit (source and local application) | TASK-033 | Separate reviewer checks all SECURITY.md categories; document evidence and findings; no fake pass results. SEC-011–SEC-012. | Pending |
| TASK-035 | Remediate and retest audit findings (affected files) | TASK-034 | Document and resolve findings; re-review changed code and repeat relevant tests; independent verification; unresolved issues block release. SEC-013. | Pending |
| TASK-036 | Choose static host and verify deployed CSP (deployment settings, not new runtime dependencies) | TASK-035 | HTTPS; both meta and response header verified; same-origin CSS/JS/JSON work; no unsafe allowances; verify actual response headers, asset paths and navigation. ADR-010; SEC-005–SEC-006. | Pending |
| TASK-037 | Final course acceptance and live defense check | TASK-036 | All five grading categories have recorded evidence; constitution filename/commit confirmed; developer independently explains and modifies state/DOM logic; no unresolved release blockers or placeholders. DG-025–DG-026. | Pending |
| TASK-038 | Final documentation and release commit | TASK-037 | Approved README run instructions and URL, final test/security records, manual roadmap completion, reviewed Git commit; developer authorizes push/submission. DG-011, DG-024; WORKFLOW.md 6. | Pending |

## 7. Course evaluation coverage

Use this checklist before final submission; all criteria are required, not merely optional tasks. Evidence is currently not collected.

| Evaluation category | Weight | Requirements / planned evidence |
|---|---:|---|
| Semantic HTML & CSS System | 25% | TC-003–TC-010, A11Y-001–A11Y-010; TASK-029–TASK-032: valid HTML, design tokens, WCAG 2.1 AA review. |
| Vanilla JS & DOM State Engine | 20% | TC-011–TC-017, FR-005; TASK-012–TASK-025, TASK-031: correct evolution, delegated DOM events, state, Fetch/storage, zero frameworks. |
| DOM Security & XSS Defense | 25% | SEC-001–SEC-013; TASK-034–TASK-036: safe sinks, validation, independent audit/remediation, meta and HTTP CSP. |
| Community Solution & Mobile UX | 20% | SPECIFICATIONS.md 3.1, FR-001–FR-005, NFR-001–NFR-002; TASK-027–TASK-032: concise context and working simulator across small, medium, desktop. |
| Live Defense & DOM Manipulation | 10% | DG-025; TASK-037: independent explanation and modification of client state/DOM logic without AI. |

Dependency RFC protocol remains mandatory if proposed; no dependency is required. Confirm instructor acceptance of constitution filename; commit it to Git.

## 8. Manual task completion record

Copy this template for each completed task and fill actual results only. Do not pre-mark tasks as completed. Update the status table and current authorized task manually after review.

```text
Task ID:
Status:
Approved implementation plan / scope:
Date completed:
Changes implemented:
Files created or modified:
Requirements and decisions addressed:
Verification performed and actual results (reference TESTING.md or SECURITY.md):
Remaining issues / approved deviations:
Developer acceptance:
Git commit (if made):
Next proposed task (not authorization):
```

No implementation completion records exist yet.
