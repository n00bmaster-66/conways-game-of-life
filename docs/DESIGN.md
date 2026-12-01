# Application Design

## 1. Document Purpose

This document defines the approved functional design, creative direction, visual identity, and user experience of the Conway's Game of Life project.

In accordance with DG-006 and DG-007 of `SPECIFICATIONS.md`, this document elaborates on the application's functional requirements and establishes the design specifications that AI assistants must follow during development.

Functional design decisions must reference their corresponding requirement identifiers in `SPECIFICATIONS.md`.

Technical implementation approaches shall be defined separately in `ARCHITECTURE.md`.

All design decisions and modifications must follow the approval procedures established in Section 5 of `WORKFLOW.md`.

## 2. Design Principles

The following principles shall guide the functional and visual design of the application:

| Principle | Description |
|---|---|
| Simplicity | Avoid unnecessary functionality, interface elements, and visual complexity, in accordance with NFR-002. |
| Functional Priority | Maintain the simulator as the primary feature of the application, with the homepage serving as introductory context. |
| Visual Consistency | Maintain a coherent visual language across the application. |
| Visual Hierarchy | Organize content and interface elements according to their relative importance. |
| Intentional Design | Every interface element must serve a justified functional or visual purpose. |
| Accessibility | Incorporate the accessibility requirements established in Section 8 of `SPECIFICATIONS.md` throughout the design process. |

These principles shall guide subsequent design decisions without prescribing specific visual or technical implementations.

## 3. Application Structure

### 3.1. Page Organization

The application consists of two primary pages:

| Page | Requirements | Purpose |
|---|---|---|
| Homepage | FR-001, FR-002, FR-003 | Provide introductory context about Conway's Game of Life and access to the simulator. |
| Simulator | FR-004, FR-005 | Provide the primary interactive functionality of the application. |

Both pages shall maintain a consistent visual identity while utilizing layouts appropriate to their respective purposes.

### 3.2. Navigation

Navigation between the homepage and simulator page shall be bidirectional and available through a shared header.

### 3.3. Header

Both pages shall utilize a shared header with two possible states:

- **Expanded:** Displays the navigation bar and a short contextual description.
- **Collapsed:** Displays the navigation bar without the contextual description.

The default header state shall depend on the current page:

| Page | Default State |
|---|---|
| Homepage | Expanded |
| Simulator | Collapsed |

Users shall be able to manually expand or collapse the header on either page.

When expanded, the header shall display the description corresponding to the current page by default.

Hovering over or placing keyboard focus on a navigation link shall temporarily display the description corresponding to its destination page. When the interaction ends, the description shall return to that of the current page.

Navigating between pages shall restore the destination page's default header state.

Header functionality must remain accessible on devices that do not support hover interactions.

#### 3.3.1. Header Dimensions and Positioning

The header shall be positioned at the top of the page within the normal document flow, with its navigation bar horizontally centered.

The initial target dimensions are:

| Element | Dimension |
|---|---|
| Collapsed header height | Approximately 80px |
| Expanded header height | Approximately 220px |
| Navigation bar maximum width | 360px |
| Navigation bar height | 52px |
| Navigation font size | 16px |
| Header horizontal padding | 24px |
| Description maximum width | 600px |

These dimensions shall remain adaptable to responsive layouts, content requirements, and accessibility requirements.

#### 3.3.2. Navigation Appearance

The navigation bar shall not have a shared background surface surrounding its navigation links.

Navigation links shall maintain sufficient spacing between one another and utilize colors visually related to the primary page background and global color palette.

A subtle accent-colored shadow shall accompany the navigation links. The navigation option corresponding to the current page shall utilize the accent color as its primary background color.

Hovering over a navigation option shall produce a subtle bounce and a small, localized outward ripple effect resembling a disturbance on water.

The navigation appearance may be refined during implementation through explicitly approved design modifications.

#### 3.3.3. Header Interactions and Animations

The header expansion control shall utilize a directional chevron positioned at the bottom-right corner of the header, indicating the available expansion or collapse action.

Users shall also be able to expand or collapse the header by clicking or tapping its non-interactive areas without interfering with navigation links or other interactive elements.

Header expansion and collapse shall utilize a smooth, subtle transition with an initial duration of 300ms.

Contextual description transitions shall have an initial duration of 200ms.

Decorative glider animations may accompany designated navigation links and buttons. These animations shall reproduce the actual evolutionary states of a Conway's Game of Life glider, initially using CSS keyframe animations.

Decorative animations shall respect user preferences for reduced motion.

All contextual descriptions shall initially utilize styled placeholder content until their final wording is discussed and approved.

### 3.4. Footer

The footer shall be present exclusively on the homepage. The simulator page shall not contain a footer.

The footer shall contain:

- References to the sources used for the application's factual content.
- Author credits.
- A link to the project's GitHub repository.

Styled placeholders shall be used until the corresponding content and URLs are finalized.

The footer shall maintain a simple appearance consistent with the application's visual identity.

## 4. Homepage Design

### 4.1. Homepage Structure

The homepage shall contain the following primary content sections, excluding the shared header and footer:

| Section | Purpose |
|---|---|
| Introduction | Provide a concise introduction to Conway's Game of Life and the concept of cellular automata. |
| Rules | Present the four fundamental rules of Conway's Game of Life. |
| Significance and Contributions | Explain why Conway's Game of Life is important and what makes it significant. |
| Simulator Access | Provide a direct invitation to access the simulator. |

The homepage shall also include an internal section navigation component for these sections.

### 4.2. Introduction Section

The introduction section shall contain introductory text and a visual illustration of the glider gun.

The glider gun illustration shall be implemented as a built-in animated visual component that accurately represents its cellular evolution.

On larger screens, the introductory text shall be positioned to one side and the glider gun illustration to the right side.

On smaller screens, the glider gun illustration may be reduced in size or repositioned below the text, provided that the section remains responsive and visually coherent.

The exact introductory text shall be determined later. Styled placeholder content shall be used until the text is finalized.

### 4.3. Rules Section

The rules section shall present the four fundamental rules of Conway's Game of Life using a 2x2 grid layout.

Each grid item shall contain:

- A visual illustration of the corresponding rule.
- The rule name.
- A short explanatory text.

The rules to be presented are:

- Underpopulation
- Survival
- Overpopulation
- Reproduction

The rules grid shall occupy most of the available content width.

For responsive layouts, the rules section may reduce in size or transition to a single-column layout.

The exact explanatory text shall be determined later. Styled placeholder content shall be used until the text is finalized.

### 4.4. Significance and Contributions Section

The significance and contributions section shall contain a heading and concise text explaining why Conway's Game of Life matters.

The exact content shall be determined later. Styled placeholder content shall be used until the text is finalized.

### 4.5. Simulator Access Section

The simulator access section shall contain a heading and a direct navigation control labeled as a transition to the simulator.

The section shall invite users to continue exploring Conway's Game of Life through the simulator.

The exact wording shall be determined later. Styled placeholder content shall be used until the text is finalized.

### 4.6. Section Separation

The homepage content sections shall be visually separated by subtle dividing lines.

### 4.7. Homepage Section Navigation

The homepage shall include an internal navigation component linking to its primary content sections.

On larger screens, this navigation component shall be positioned to the left side of the homepage content.

Its responsive behavior on smaller screens shall be defined in Section 9 of this document.

## 5. Simulator Design

### 5.1. Simulator Workspace

The simulator page shall provide the primary interactive functionality established in FR-004 and FR-005 of `SPECIFICATIONS.md`.

The simulation board shall occupy the primary content area of the page, maximizing the available space for visualization and interaction.

A centralized control bar shall be positioned below the simulation board.

The control bar shall contain the following buttons:

- Stop
- Run
- Next step
- Reset

The control bar shall also contain two sliders:

- A slider for adjusting simulation speed.
- A slider for adjusting the dimensions of the simulation grid by changing the number of cells.

The workspace shall prioritize the simulation board while maintaining accessible and intuitive controls consistent with the application's visual identity.

### 5.2. Simulation Board

The simulator shall distinguish between the simulation universe and the visible grid.

The simulation universe shall approximate the infinite grid defined by Conway's Game of Life without imposing fixed spatial boundaries on cellular evolution, subject to the computational limitations of the device.

Cells outside the visible grid shall continue evolving according to the established simulation rules.

The visible grid shall represent a finite portion of the simulation universe and shall utilize square cells arranged within a rectangular layout.

Adjusting the grid dimensions shall change the portion of the simulation universe visible to the user without modifying its underlying state.

Reducing the grid dimensions shall not delete cells outside the visible area. Increasing the grid dimensions shall reveal existing cells within the newly visible area.

Grid resizing shall occur relative to the center of the visible grid.

The simulation universe shall initially contain no living cells.

The Reset control shall clear the entire simulation universe, including cells outside the visible grid.

The technical implementation of the simulation universe shall be defined in `ARCHITECTURE.md`.

#### 5.2.1. Grid Panning

The simulator shall allow users to navigate the simulation universe by moving the visible grid horizontally and vertically.

Panning shall change only the visible portion of the simulation universe without modifying cellular states, simulation speed, or generation progression.

Users shall be able to follow cellular patterns that move beyond the initially visible area.

Panning shall remain available while the simulation is running or paused.

### 5.3. Simulation Controls

| Control | Behavior |
|---|---|
| Stop | Pause automatic generation updates while preserving the current simulation state. |
| Run | Start or resume automatic generation updates. |
| Next step | Advance the simulation by exactly one generation while paused. |
| Reset | Stop the simulation and clear the grid, returning all cells to their dead state. |
| Speed slider | Adjust the frequency of automatic generation updates. |
| Grid size slider | Adjust the dimensions of the simulation grid by changing the number of cells. |

While the simulation is running, the Run and Next step buttons shall be disabled.

While the simulation is paused, the Stop button shall be disabled.

The controls shall provide appropriate visual feedback indicating their current availability and state.

### 5.4. Cell Interaction

The simulator shall provide two interaction modes:

- **Draw mode:** Allows users to modify cellular states.
- **Pan mode:** Allows users to navigate the simulation universe without modifying cellular states, as established in Section 5.2.1.

| Interaction | Draw Mode | Pan Mode |
|---|---|---|
| Click or tap | Toggle an individual cell between alive and dead. | No cellular modification. |
| Pointer or touch dragging | Draw multiple living cells. | Move the visible grid. |
| Keyboard interaction | Navigate and modify individual cells. | Move the visible grid. |

Draw mode shall be the default interaction mode.

Cellular modification shall only be available while the simulation is paused. Panning shall remain available while the simulation is running or paused.

Users shall be able to switch between interaction modes through a dedicated control.

### 5.5. Simulation Information

The simulator shall display the following information alongside its controls:

| Indicator | Description |
|---|---|
| Generation | Number of completed simulation steps. |
| Population | Total number of living cells throughout the simulation universe, including cells outside the visible grid. |
| Status | Indicates whether the simulation is running or paused. |
| Grid dimensions | Current dimensions of the visible grid. |

The displayed information shall remain synchronized with the current simulation state.

The indicators shall maintain a compact appearance without unnecessarily reducing the available simulation workspace.

### 5.6. Initial Simulation Configuration

The simulator shall utilize the following initial configuration:

| Property | Value |
|---|---|
| Default visible grid | 60 × 30 cells |
| Minimum visible grid | 20 × 10 cells |
| Maximum visible grid | 120 × 60 cells |
| Default simulation speed | 5 generations per second |
| Minimum simulation speed | 1 generation per second |
| Maximum simulation speed | 30 generations per second |
| Initial simulation status | Paused |
| Initial population | 0 |
| Initial generation | 0 |
| Default interaction mode | Draw mode |

These configuration values may be refined following performance, usability, and responsive design verification, subject to explicit developer approval.

### 5.7. Additional Functionality

#### 5.7.1. Predefined Patterns

The simulator shall allow users to select predefined Conway's Game of Life patterns.

Pattern data shall be retrieved from a local JSON file using the Fetch API, in accordance with TC-016 of `SPECIFICATIONS.md`.

Retrieved data must comply with the validation requirements established in SEC-007.

The available patterns and their placement behavior remain TBD.

#### 5.7.2. Persistent Preferences

The simulator shall preserve the following user preferences through local storage:

- Simulation speed.
- Visible grid dimensions.

Previously saved and validated preferences shall take precedence over the corresponding default configuration values established in Section 5.6.

Client-side storage shall comply with TC-017, SEC-009, and SEC-010 of `SPECIFICATIONS.md`.

## 6. Visual Identity

### 6.1. Creative Direction

The application shall adopt a retro computational aesthetic inspired by early computer interfaces, cellular automata, and pixel-based graphics.

The visual identity shall utilize dark backgrounds, green accent colors, subtle shadows, understated borders, and grid-based illustrations.

Both pages shall maintain a consistent visual identity without introducing unnecessary decorative complexity.

### 6.2. Global Color Palette

The application shall utilize the following initial global color palette:

| Color | Value |
|---|---|
| Primary background | #171915 |
| Component surface | #272E23 |
| Hover surface | #343D2D |
| Primary accent | #B5D96C |
| Primary text | #DCE6C9 |
| Secondary text | #98AA83 |
| Decorative borders | #52623F |
| Interactive borders | #80936A |

The global color palette shall be implemented through reusable CSS custom properties in accordance with TC-007 of `SPECIFICATIONS.md`.

Color combinations must satisfy the applicable accessibility requirements established in Section 8 of `SPECIFICATIONS.md`.

### 6.3. Typography

Monospaced typography shall be used for headings, navigation, simulator controls, and simulation statistics.

Body text shall utilize system sans-serif typography to maintain readability.

Typography shall rely exclusively on locally available system fonts without requiring external font resources.

### 6.4. Visual Characteristics

Components shall utilize slightly rounded corners, subtle accent-colored shadows, and understated borders where appropriate.

Illustrations shall primarily utilize grid-based and pixel-inspired visuals consistent with the application's computational aesthetic.

The visual identity may be refined during implementation through explicitly approved design modifications.

## 7. Design System

### 7.1. Color Tokens

The approved global color palette established in Section 6.2 shall utilize the following CSS custom properties:

| Token | Value |
|---|---|
| `--color-background` | #171915 |
| `--color-surface` | #272E23 |
| `--color-surface-hover` | #343D2D |
| `--color-accent` | #B5D96C |
| `--color-text` | #DCE6C9 |
| `--color-text-muted` | #98AA83 |
| `--color-border` | #52623F |
| `--color-border-interactive` | #80936A |

The following additional semantic color tokens shall derive their values from the global palette:

| Token | Initial Value |
|---|---|
| `--color-cell-alive` | `--color-accent` |
| `--color-cell-dead` | `--color-surface` |
| `--color-focus` | `--color-accent` |
| `--color-accent-glow` | Primary accent with reduced opacity. |

Reusable color values must be obtained from the defined design tokens rather than independently declared throughout the stylesheets.

### 7.2. Spacing

The application shall utilize the following initial spacing scale:

| Token | Reference Size |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 24px |
| `--space-6` | 32px |
| `--space-7` | 48px |
| `--space-8` | 64px |

The spacing scale shall promote consistency throughout component padding, layout spacing, and section separation.

### 7.3. Typography Scale

| Element | Initial Reference Size |
|---|---|
| Primary heading | 36px |
| Section heading | 28px |
| Subheading | 20px |
| Body text | 16px |
| Secondary text | 14px |

Typography and general spacing shall use relative units where appropriate to support responsive layouts and user accessibility preferences.

### 7.4. Component Conventions

Buttons, navigation links, sliders, and other interactive components shall maintain consistent styling derived from the approved design tokens.

Interactive components shall provide visually distinguishable default, hover, focus, active, and disabled states where applicable.

Components shall utilize subtle borders and slightly rounded corners, with an initial corner radius of 4px where appropriate.

Simulation cells shall remain square and utilize the corresponding living and dead cell color tokens.

Cellular states must also remain distinguishable without relying exclusively on color, in accordance with A11Y-006 of `SPECIFICATIONS.md`.

Design system values may be refined during implementation through explicitly approved modifications.

## 8. Interaction Design

### 8.1. Interaction Feedback

Interactive elements shall provide clear and consistent visual feedback through their applicable interaction states, as established in Section 7.4.

Visual feedback shall remain consistent with the approved design system and shall not rely exclusively on color to communicate information or state changes.

### 8.2. Animations and Transitions

Animations and transitions shall remain subtle, purposeful, and consistent with the application's retro computational aesthetic.

The header and navigation animations shall follow the specifications established in Sections 3.3.2 and 3.3.3.

Animations must not interfere with navigation, cellular manipulation, simulation controls, or other application functionality.

Decorative motion shall respect user preferences for reduced motion.

### 8.3. Interaction Accessibility

Application interactions shall comply with the accessibility requirements established in Section 8 of `SPECIFICATIONS.md`.

Essential functionality must not depend exclusively on hover interactions, pointer gestures, or visual feedback.

### 8.4. Interaction Consistency

Equivalent interactions and controls shall maintain consistent behavior and visual feedback throughout the application.

Simulator interactions shall follow the behavior established in Section 5 of this document.

## 9. Responsive Design

### 9.1. General Requirements

Both application pages shall adapt to mobile, tablet, and desktop viewports in accordance with NFR-001 and A11Y-010 of `SPECIFICATIONS.md`.

Responsive layouts shall preserve functionality, readability, visual consistency, and accessibility.

### 9.2. Header

The navigation bar shall remain horizontally centered across supported viewport sizes.

Header dimensions and spacing shall adapt to the available space while preserving the functionality established in Section 3.3.

### 9.3. Homepage

The homepage shall utilize the following responsive layout conventions:

| Component | Responsive Behavior |
|---|---|
| Section navigation | Transition from left-side vertical navigation to compact horizontal navigation above the content on smaller viewports. |
| Introduction | Reduce the glider gun illustration size or reposition it below the introductory text when necessary. |
| Rules | Transition from a 2x2 grid to a single-column layout when necessary. |
| Text content | Adapt to the available content width while maintaining readability. |
| Footer | Reorganize its contents vertically when horizontal space becomes insufficient. |

### 9.4. Simulator

The simulator shall prioritize the available workspace for the visible simulation grid.

The centralized control bar and simulation information indicators shall wrap or reorganize when horizontal space becomes insufficient.

All simulator functionality shall remain accessible across supported viewport sizes.

Responsive layout changes must not modify cellular states, simulation progression, or the user's selected grid dimensions.

### 9.5. Responsive Implementation

Responsive breakpoints shall be determined according to content and layout requirements rather than arbitrary device classifications.

Specific responsive implementation decisions shall be established in `ARCHITECTURE.md` or refined during implementation through explicitly approved design modifications.
