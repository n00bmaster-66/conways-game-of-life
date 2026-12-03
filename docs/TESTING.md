# Testing and Verification

**Status:** Proposed test plan; no source code has been tested and no results have been recorded. This file supports DG-022–DG-024 of [SPECIFICATIONS.md](SPECIFICATIONS.md). Expected behavior comes from [DESIGN.md](DESIGN.md) and the proposed [ARCHITECTURE.md](ARCHITECTURE.md). Where a technical choice remains proposed, finalize it before running the affected test. The developer approves the implementation and manually updates [ROADMAP.md](ROADMAP.md).

## 1. Test procedure and evidence

Use a local static HTTP server and a current browser with DevTools. Test pure engine functions independently using a developer-approved temporary browser test page or console harness; do not add a framework or ship test-only controls. Use browser inspection and manual interaction for integration, responsive, accessibility and performance checks. Use a separate authorized test copy for corrupted data and failure scenarios. Record browser/version, device or emulated viewport, zoom, input method, date, code commit (if available), steps and observed results. Expected results are not evidence.

Test IDs use `TEST-` followed by three digits. Statuses: **Not run**, **Pass**, **Fail**, **Blocked**. All listed tests start Not run. A failed case is investigated and retested after an approved fix. Additional cases may be added with approval. Security-specific evidence is kept in [SECURITY.md](SECURITY.md).

## 2. Planned functional cases

| ID | Test / procedure | Expected result | Traceability |
|---|---|---|---|
| TEST-001 | Round-trip origin, negative and widely separated integer coordinates; reject unsafe/fractional values. | Unique canonical keys; no collisions or wrap; invalid input rejected. | FR-005; TASK-012 |
| TEST-002 | Advance an empty universe and a single isolated live cell. | Both yield empty sets; input unchanged. | FR-005; TASK-013 |
| TEST-003 | Advance a 2×2 block at (0,0), (1,0), (0,1), (1,1). | Identical living set after each step. | FR-005; TASK-013 |
| TEST-004 | Advance horizontal blinker at (-1,0), (0,0), (1,0) twice. | First result (0,-1), (0,0), (0,1); second restores original. | FR-005; TASK-013 |
| TEST-005 | Advance glider at (1,0), (2,1), (0,2), (1,2), (2,2) four times. | Original configuration displaced (+1,+1); five living cells; no clipping. | FR-005; TASK-013 |
| TEST-006 | Run two widely separated patterns, including negative coordinates. | Independent correct evolution; no artificial boundary or wrap. | FR-005, NFR-006; TASK-013 |
| TEST-007 | Load simulator with fresh storage. | Empty 80×40 visible grid, paused, generation/population zero, 5 generations/sec. | DESIGN.md 5.6; TASK-014–TASK-018 |
| TEST-008 | Toggle cells by click/tap; draw short and fast strokes while paused and running, including on grid gaps at default and maximum sizes. | Toggle once per activation; drag paints living cells, without double-toggle or gaps from fast movement. Running generations evolve from the edited state. | DESIGN.md 5.4; TASK-018, TASK-022 |
| TEST-009 | Press Next step once while paused; press Run twice, then Stop. | One generation for Next step; only one timer; Stop preserves state; disabled controls match running state. | DESIGN.md 5.3; TASK-018–TASK-019 |
| TEST-010 | Continuously adjust speed while running, change between min/max, then pause, hide and resume or leave the page. | Generations continue during adjustment and follow the current speed; no overlapping timers or catch-up after hiding; scheduling stops on pause/exit. | DESIGN.md 5.3, 5.6; TASK-019 |
| TEST-011 | Resize smaller while a live pattern crosses the visible boundary; expand again using the slider and mouse wheel. Test with the page scrolled at different positions and after releasing the slider. Try the wheel over the board after focusing controls and elsewhere. | The page scroll position, board frame and controls remain fixed during resizing; the grid follows input continuously; the global set and generation remain unchanged; hidden cells are revealed again; viewport remains centered. Wheel resizes over the board regardless of focus; normal scrolling remains available elsewhere. | DESIGN.md 5.2; TASK-020 |
| TEST-012 | Run a glider beyond the visible area, pan to its predicted location. | Glider evolves beyond viewport and can be recovered; pan does not affect state or generation except normal running ticks. | DESIGN.md 5.2–5.2.1; TASK-021 |
| TEST-013 | Pan using right-button drag and arrow keys while running and paused; draw while running. | Panning is responsive and does not accidentally modify cells; drawing takes effect during the run and subsequent generations apply the rules. | DESIGN.md 5.4; TASK-021–TASK-022 |
| TEST-014 | Reset with living cells both visible and hidden while running. | Timer stopped, all living cells removed, generation/population zero; view/preferences unchanged per approved architecture. | DESIGN.md 5.2–5.3; TASK-018, TASK-023 |
| TEST-015 | Fetch valid catalog and place approved pattern; then simulate HTTP failure and malformed JSON. | Valid pattern coordinates loaded and placed as approved; invalid catalog rejected, accessible error, core simulator still works. | TC-016, SEC-007; TASK-024 |
| TEST-016 | Save valid speed/dimensions, reload, then test invalid/unavailable storage. | Valid prefs restored; invalid values fall back; no sensitive data or simulation state; no crash. | TC-017, SEC-009–SEC-010; TASK-025 |
| TEST-017 | Open home then simulator and return; test chevron, header background, nav links, hover/focus. | Correct per-page defaults; toggle works; descriptions preview and restore; navigation never accidentally toggles. | FR-003; TASK-004–TASK-007 |
| TEST-018 | Check internal links, rules cards, CTA, reference links and footer. | Four sections and rules, valid anchors, accurate approved text/diagrams, homepage-only footer, actual approved URLs. | FR-001–FR-003, NFR-005; TASK-027–TASK-028 |
| TEST-019 | Observe gun demo; pause/resume; enable reduced motion; hide document; navigate away. | Authentic generation evolution within approved replay cycles, accessible controls, no uncontrolled growth or continuing hidden-page work. | DESIGN.md 4.2; TASK-026 |
| TEST-020 | Use simulator after visiting homepage animation; inspect DOM state and counters through repeated runs. | Independent page states; no duplicated engine or timers; generation, population and viewport indicators match state. | TC-013; TASK-023, TASK-031 |

## 3. Accessibility, responsive and performance cases

| ID | Test / procedure | Expected result | Traceability |
|---|---|---|---|
| TEST-021 | Validate HTML on both pages; inspect rendered markup and linked assets. | Semantic hierarchy, landmarks, no divs, valid attributes, no inline CSS/JS, proper title and language, external CSS and modules; no runtime libraries. | TC-001–TC-010, TC-019–TC-021; TASK-029 |
| TEST-022 | Review applicable WCAG 2.1 AA criteria; measure actual foreground/background and control contrast, including hover/focus and states. | Applicable criteria pass; non-color indicators, readable contrast, visible focus. Record criteria checked and exceptions with rationale; selected tests alone do not prove conformance. | A11Y-001, A11Y-005–A11Y-006; TASK-029–TASK-030 |
| TEST-023 | Exercise header, pan, controls and navigation with the keyboard; press Space/Enter on the board. | Logical order; pan arrows work without board focus; focused form controls keep their arrow behavior; Space/Enter do not change cells; no trap; focus restored after resize. Record the lack of keyboard cell editing as an accessibility limitation. | A11Y-002–A11Y-007; TASK-030 |
| TEST-024 | Use available screen reader to navigate both pages, identify grid cell coordinates/states, controls and status. | Accurate accessible names/roles/states; meaningful static alternatives; no per-generation announcement flood. Record barriers, including keyboard cell editing. | A11Y-003–A11Y-004, A11Y-008–A11Y-009; TASK-030 |
| TEST-025 | Verify reduced motion, pause of continuous animation, no disruptive flashing. | Motion alternatives respect preference and animation can be stopped; no lost essential functionality. | A11Y-001; TASK-030 |
| TEST-026 | Test representative widths 320, 375, 768, 1024, 1440 CSS px; portrait/landscape and real touch device if available. | Header works; homepage navigation rearranges; illustration and rules stack as needed; controls wrap; the board fits without scrolling or clipping. Changing grid dimensions leaves the board and control deck in place. | NFR-001, DESIGN.md 9; TASK-032 |
| TEST-027 | Resize text to 200%, zoom/reflow at equivalent 320 CSS px (400% from 1280), use keyboard and touch. | Text and controls remain readable/operable; content reflows without board scrolling; no state loss. | A11Y-010; TASK-032 |
| TEST-028 | Profile default and max grid, sparse/dense live sets, resize/pan, 1/5/30 requested generations per second and extended runs. | Record actual completed rate, render cost, responsiveness and memory trend; no duplicate timers, lost cells or unbounded demo growth; propose refinements if targets not met. | NFR-006; TASK-033 |
| TEST-029 | Inspect fetched and persisted data failure handling and security review evidence. | No unsafe rendering, no invalid state transitions or leakage; all applicable SECURITY.md checks recorded and remediated. | SEC-001–SEC-013; TASK-034–TASK-035 |
| TEST-030 | Test deployed HTTPS pages, module and JSON paths, navigation and CSP console/headers. | Same-origin app works under strict meta + HTTP policies; unauthorized resources blocked; no missing assets. | SEC-005–SEC-006; TASK-036 |
| TEST-031 | Developer explains generation, state/viewport distinction and delegated DOM events and makes a small independent state/DOM logic change in a safe test copy without AI. | Developer demonstrates actual understanding and modification; restore or review test changes. | DG-025; TASK-037 |

## 4. Results and defect records

Record only actual observations. Use the following template for each executed test; defects can be linked by test ID and a descriptive label until a separate tracking need arises.

```text
Test ID:
Date / commit:
Environment:
Steps / fixture:
Expected:
Actual:
Status (Not run / Pass / Fail / Blocked):
Evidence or reproducible defect:
Approved fix / affected files:
Retest date and actual result:
Reviewer / developer acceptance:
```

No results, defects or conformance claims have been recorded. Full applicability review of WCAG 2.1 AA and actual security evidence remain required before delivery.
