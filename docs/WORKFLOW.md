# Development Workflow

## 1. Document Purpose

This document defines the operational procedures governing collaboration between the developer and AI assistants throughout the development of the Conway's Game of Life project.

In accordance with DG-018 of `SPECIFICATIONS.md`, its purpose is to establish a consistent development workflow through which project documentation, implementation tasks, AI assistance, and development progress are coordinated.

All procedures established within this document must comply with the approved project documentation and preserve the developer's authority over development decisions, as established in DG-015.

## 2. Human and AI Responsibilities

In accordance with DG-015 and DG-016 of `SPECIFICATIONS.md`, the developer retains final decision-making authority throughout the project.

### 2.1. Developer Responsibilities

- Establish and approve project requirements, architecture, and design decisions.
- Authorize implementation tasks.
- Review proposed changes and approve their completion.
- Maintain the project documentation and development progress.

### 2.2. AI Responsibilities

- Provide technical guidance, alternatives, and justified recommendations.
- Identify potential problems, inconsistencies, and improvements.
- Generate implementations within the authorized task scope.
- Explain proposed implementations and technical decisions when requested.
- Assist with code review, debugging, testing, and security verification.

AI assistants must distinguish recommendations from approved decisions and must not act beyond their authorized responsibilities.

## 3. Context Management

Before performing an authorized task, AI assistants must:

1. Review `RULES.md` and `SPECIFICATIONS.md`.
2. Consult `ROADMAP.md` to identify the current authorized task and its development context.
3. Review the applicable specifications in `DESIGN.md` and `ARCHITECTURE.md` to ensure that the implementation respects the approved creative direction, functional design, and technical architecture.
4. Review the relevant sections of the remaining project documentation.
5. Inspect the existing source code relevant to the task.
6. Identify missing information or contradictions in accordance with DG-005 of `SPECIFICATIONS.md`.

AI assistants must use the current versions of the project documentation and source code rather than rely on assumptions or potentially outdated conversational context.

Only information relevant to the authorized task should be included in the working context, while preserving all applicable project requirements and constraints.

## 4. Development Workflow

Development shall follow the roadmap-driven approach established in DG-008 through DG-014 of `SPECIFICATIONS.md`.

Each development task shall follow this sequence:

1. **Context review:** Identify the authorized task, applicable requirements, and existing implementation.
2. **Discussion:** Evaluate relevant implementation alternatives and their implications.
3. **Planning:** Establish the proposed implementation approach, affected files, and expected results.
4. **Approval:** Obtain explicit developer authorization before implementation.
5. **Implementation:** Perform only the approved changes.
6. **Verification:** Review and test the implementation against the approved requirements.
7. **Acceptance:** Obtain developer approval of the completed implementation.
8. **Progress update:** The developer manually updates `ROADMAP.md` to reflect the completed task and its results.

Any necessary deviation from the approved implementation plan must be discussed and authorized before proceeding.

## 5. Documentation Management

Documentation creation and modification must follow the approval requirements established in DG-003 and the referential integrity requirements established in DG-004 of `SPECIFICATIONS.md`.

Documentation shall be developed through the following procedure:

1. Discuss the intended content and its purpose.
2. Present the exact proposed wording.
3. Obtain explicit developer approval.
4. Incorporate only the approved content.

When developing a new document progressively, AI assistants must present only the sections currently under discussion and must not generate the document file until the developer explicitly confirms its completion.

Existing approved content must remain unchanged unless a modification is explicitly discussed and approved.

Documentation must remain concise, avoid unnecessary duplication, and reference existing definitions and requirements wherever appropriate.

## 6. Version Control

Git shall be used to maintain the version history of the project.

Source code and documentation changes must be reviewed before being committed.

Each commit should represent a coherent set of approved changes and include a descriptive commit message.

AI assistants must not independently commit, push, discard, or overwrite project changes without explicit developer authorization.

Git history shall serve as the primary versioning mechanism for project documentation instead of maintaining multiple manually numbered versions of the same document.

## 7. Review and Task Completion

In accordance with DG-014 and DG-022 of `SPECIFICATIONS.md`, each implementation task must be reviewed and verified before being considered complete.

The review must establish that:

- The implementation satisfies the authorized task and its applicable requirements.
- The implementation complies with the approved technical architecture and design specifications.
- No unauthorized functionality, dependencies, or modifications have been introduced.
- Relevant functional, accessibility, security, and performance considerations have been addressed.
- Applicable testing and verification results have been recorded.
- The developer has reviewed and explicitly accepted the implementation.

Following acceptance, the developer shall manually update `ROADMAP.md` in accordance with DG-011 of `SPECIFICATIONS.md`.

Successful code generation alone does not constitute task completion.
