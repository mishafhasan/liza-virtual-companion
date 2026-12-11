# Liza design system

`src/index.css` owns the semantic color tokens. Tailwind and the shared controls consume those tokens, and the landing page aliases them for its scene styling.

| Role | Color | Use |
|---|---|---|
| Background | `#FBF7F2` | Ivory page canvas |
| Foreground | `#241833` | Plum text and the immersive call surface |
| Card | `#FFFFFF` | Forms, cards, overlays, and the workspace header |
| Primary | `#5B2A91` | Actions, active controls, and focus indicators |
| Secondary | `#E8DFFB` | Selected states and lavender emphasis |
| Muted foreground | `#5F516A` | Body descriptions, timestamps, and supporting text |
| Border | `#D8CCD9` | Surface divisions |
| Blush and sage | `#F4E2DC`, `#E3EEE6` | Interview and language accents |

Use Georgia for page and section headings and system sans-serif for controls and reading text. Use shared buttons, inputs, tabs, selects, and dialogs through `src/components/ui`. Keep clear text labels on form fields and accessible names on icon controls. Make the current route visible and preserve focus through dialogs and sheets.

The workspace uses a compact header and stacks its navigation on mobile. Chat and practice sessions keep messages and input close together. Reserve the full plum surface for a call in progress. Page content and controls stay available in reduced motion.
