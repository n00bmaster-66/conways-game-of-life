# Development Decisions

**Status:** Review draft. This record distinguishes already approved decisions from newly proposed technical choices. Approval of this file does not authorize any implementation task.

## 1. Record conventions

An Architecture Decision Record (ADR) uses the identifier `ADR-` followed by a three-digit sequential number. **Accepted** means the developer previously approved the decision; **Proposed** means it requires review; **Deferred** means a specific choice remains unresolved; **Superseded** means a later approved record replaces it. Preserve past rationale when revising; reference the replacement record by its defined ID. See DG-004 and DG-015 of [SPECIFICATIONS.md](SPECIFICATIONS.md) and Section 5 of [WORKFLOW.md](WORKFLOW.md).

## 2. Existing decisions

### ADR-001 — Framework-free stack
**Status:** Accepted. **Context:** Course mandate and developer constraints (TC-001–TC-002).

**Decision:** Use HTML5, CSS and Vanilla ES6+ JavaScript with no third-party runtime libraries. **Alternatives:** p5.js or other frameworks/libraries. **Rationale and consequences:** Native browser APIs suffice; direct access to DOM, CSS and state supports the course objectives. All algorithms and browser integration remain our responsibility. Any proposed dependency follows DG-019–DG-021.

### ADR-002 — Application and creative scope
**Status:** Accepted. **Context:** FR-001–FR-005; [DESIGN.md](DESIGN.md) Sections 3–7.

**Decision:** Two pages, a concise contextual homepage and primary simulator; bidirectional shared expandable header, homepage-only footer, bottom simulator controls, retro computational styling and a global design system. **Alternatives:** An educational platform, a single-page simulator, side/top control bars, light or modern dark aesthetics. **Rationale and consequences:** Preserve simplicity and give the simulator visual priority. Exact approved design details remain in DESIGN.md rather than this record.

### ADR-003 — Simulation universe independent of view
**Status:** Accepted. **Context:** DESIGN.md Sections 5.2–5.4.

**Decision:** Approximate an unbounded universe, with centered viewport resizing and panning that do not delete or change hidden cells. Reset clears the universe and stops the simulation. **Alternatives:** Fixed dead boundaries, toroidal wrapping, or discarding cells on resize. **Rationale and consequences:** Faithful cellular evolution and ability to follow moving patterns; state must be independent of rendered cells and constrained only by actual device/numeric resources.

### ADR-004 — Pattern data and persistent preferences
**Status:** Accepted in scope; technical details in ADR-008 remain proposed. **Context:** TC-016–TC-017, DESIGN.md Section 5.7.

**Decision:** Fetch predefined patterns from local JSON and preserve speed and dimensions using local storage. **Alternatives:** Hardcoded catalog and no persistence. **Rationale and consequences:** Demonstrates required browser APIs without a backend or external service; data validation, error handling and non-sensitive storage are required.

### ADR-005 — Documentation and human-controlled development
**Status:** Accepted. **Context:** SPECIFICATIONS.md Section 10 and WORKFLOW.md.

**Decision:** Separate documentation responsibilities, use granular roadmap tasks and Git history, retain manual developer authorization and progress updates. **Alternatives:** One monolithic file, unbounded autonomous implementation, manually versioned copies. **Rationale and consequences:** Explicit scope, traceability and reversible changes. The developer authorized drafting this remaining documentation set in one pass; subsequent implementation and documentation changes still follow the ordinary approval process.

## 3. Technical decisions submitted for review

### ADR-006 — Static multi-page structure and native modules
**Status:** Proposed. **Context:** [ARCHITECTURE.md](ARCHITECTURE.md) Sections 2–6.

**Decision:** Two HTML files served over HTTP(S), external modular CSS/ES modules, duplicated small semantic header markup with shared behavior; no build or backend. **Alternatives:** Single-page routing, server templates, runtime HTML fragments. **Rationale and consequences:** Native navigation, straightforward debugging and minimal tooling. A static HTTP server is necessary for module/Fetch loading; maintain shared markup consistently. Production hosting must support security headers.

### ADR-007 — Sparse engine and semantic DOM board
**Status:** Proposed. **Context:** ARCHITECTURE.md Sections 7–10 and 13–14.

**Decision:** Store living coordinates in a Set and count neighbors with a Map; use a native semantic table-based interactive grid with delegated events, roving focus and incremental DOM updates. Reuse the engine for a separate, passive canvas glider gun demonstration, replayed in bounded cycles. **Alternatives:** Dense expandable matrix, canvas-only interactive renderer, duplicated engine, CSS-only gun animation. **Rationale and consequences:** Sparse storage naturally supports offscreen evolution, while the DOM board meets the course's DOM and accessibility emphasis. A maximum 7200 visible cells and potentially large live populations require measurement; keyboard/screen reader behavior and practical touch size must be verified. Canvas is native, used only for the illustration, not as a runtime dependency. The replay cycle prevents indefinite demonstration growth while retaining authentic evolution within each cycle.

### ADR-008 — State transitions, scheduling and data contracts
**Status:** Proposed. **Context:** ARCHITECTURE.md Sections 8, 10–11.

**Decision:** Plain state object, single cancellable timeout loop, integer centered 2:1 grid dimensions (20–120 columns in increments of two), reset generation to zero while retaining preferences/view, native Draw/Pan mode control and directional alternatives; validate versioned pattern JSON and preferences. Start with block, blinker, glider and Gosper glider gun; place by union at viewport center while paused. **Alternatives:** Independent width/height sliders, one interval per action, replacing the board on pattern placement, persisting the complete universe. **Rationale and consequences:** Small UI and predictable state transitions, no duplicated timers or sensitive storage. Pattern catalog and placement, new controls, thresholds and exact contracts require review; update DESIGN.md where it still marks these decisions TBD before implementing them. Performance limits must be communicated rather than silently changing behavior.

### ADR-009 — Constitution naming
**Status:** Deferred (submission compliance check). **Context:** The teacher requires root `CLAUDE.md` or `GEMINI.md`; the developer explicitly chose `RULES.md` and will write it personally (DG-026).

**Decision pending:** Confirm teacher accepts RULES.md, or maintain an instructor-accepted root filename containing the required constitution with developer approval, while ensuring agents actually load the governing rules. **Alternatives:** Teacher-approved alternative or required named file. **Consequences:** The chosen filename is not guaranteed to satisfy grading or automatic tool discovery. No constitution has been authored or changed by this package. Resolve at TASK-001 or record an instructor-approved exception before submission.

### ADR-010 — Security and hosting
**Status:** Proposed. **Context:** SEC-005–SEC-006 and the course grading matrix.

**Decision:** Strict same-origin CSP meta plus equivalent deployment response header with frame-ancestors, no inline allowances; HTTPS static hosting, safe DOM and validated data. **Alternatives:** Meta-only deployment or a permissive policy. **Rationale and consequences:** The teacher explicitly calls for meta CSP and grades strict headers. Meta alone cannot enforce every header-only directive. Host selection is still deferred; verify deployed policy before delivery. See ARCHITECTURE.md Section 12 and SECURITY.md.

## 4. Deferred design details

These are intentionally not finalized by this record: actual homepage copy and citations; author and repository URL; final navigation effects, cell markers, responsive breakpoints and component dimensions; approved pattern catalog and placement; final gun window and loop length; performance-driven changes. Follow the applicable roadmap task and approval process. No new product feature is authorized by this record.
