# Front-End System Constitution (CLAUDE.md / GEMINI.md) 
1. MARKUP: Use semantic HTML5 elements ONLY (`<main>`, `<section>`, `<article>`). No `<div>` button hacks. 
2. STYLING: Consume `:root` CSS variables defined in `style.css`. DO NOT generate inline styles. 
3. SCRIPTING: Use ES6+ strict mode and event delegation. NEVER use `eval()` or `innerHTML`. 
4. SECURITY: Escape all dynamic text inputs using `textContent` to prevent DOM XSS.