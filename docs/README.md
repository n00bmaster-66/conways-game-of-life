# Conway's Game of Life

A framework-free, client-side web application centered on an interactive Conway's Game of Life simulator, with a concise homepage explaining the cellular automaton, its rules, significance and contributions. This personal COP2830 Web Development I project addresses the perceived gap between simulation-only tools and accessible contextual information, while keeping the simulator the primary feature.

**Project status:** Planning and documentation. The requirements, workflow and design have been approved; the remaining technical documents are review drafts. Source code has not yet been created or tested. The first proposed development step is TASK-001 in the roadmap. No task is authorized until the developer approves it.

## Planned application

- Homepage: introductory context, built-in glider gun illustration, four illustrated rules, significance, simulator link and references.
- Simulator: virtually infinite cellular universe with a finite resizable/pannable view; Run, Stop, Next step, Reset, speed control, pointer drawing, right-drag and arrow-key panning, simulation information, predefined patterns and persistent speed/grid preferences.
- Shared expandable navigation and retro computational visual identity; responsive, accessible and secure implementation.

## Technology

HTML5, modular external CSS (custom properties, Grid and Flexbox) and Vanilla JavaScript ES6+; native browser APIs for DOM, Fetch and local storage. No external frameworks, runtime libraries or build step. Git manages versions. The static application requires an HTTP(S) origin for native modules and data retrieval. Git and any local static server are development tools, not runtime dependencies.

## Documentation

| Document | Purpose |
|---|---|
| `RULES.md` (developer supplies at root) | AI system constitution. Confirm the instructor's required filename before submission. |
| [SPECIFICATIONS.md](docs/SPECIFICATIONS.md) | Authoritative requirements and restrictions. |
| [DESIGN.md](docs/DESIGN.md) | Approved functional and visual design. |
| [WORKFLOW.md](docs/WORKFLOW.md) | Human–AI development and approval process. |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Proposed technical implementation and source structure. |
| [DECISIONS.md](docs/DECISIONS.md) | Accepted, proposed and deferred decision records. |
| [ROADMAP.md](docs/ROADMAP.md) | Granular tasks, acceptance criteria and manual progress. |
| [TESTING.md](docs/TESTING.md) | Planned verification and future evidence. |
| [SECURITY.md](docs/SECURITY.md) | Security plan and future independent audit evidence. |

AI assistants must read the governing documents, identify the authorized task, inspect relevant source and propose a bounded implementation plan before modifying files. See WORKFLOW.md; the roadmap is maintained manually by the developer. Proposed decisions are not approval to implement them.

## Getting started (planned)

1. Place this README at the project root and documentation in `docs/`. Add the developer-authored constitution at the root. Initialize Git if the folder is not already a repository.
2. Review the remaining drafts and follow the first roadmap task. Create source files only as their tasks are authorized.
3. Once the page shells exist, serve the repository's application files through an approved local static HTTP server and open `index.html` at its reported local HTTP URL. Do not open through `file://`. Exact server startup command and port will be recorded when the developer chooses the environment. No server installation or configuration is claimed here.
4. Verify the application using the testing and security documents before deploying. Select HTTPS static hosting that supports the approved CSP response headers. Actual deployment URL is TBD.

The proposed source directory tree is defined in ARCHITECTURE.md Section 3. This package contains documentation only.

## Credits and references

Author credit, actual GitHub repository URL, homepage sources and pattern attribution will be finalized by the developer during the appropriate roadmap tasks. Do not treat placeholders as real URLs or citations. No license or public repository visibility has been assumed.
