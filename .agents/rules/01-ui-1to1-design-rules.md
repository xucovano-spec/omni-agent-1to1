---
trigger: always_on
description: Enforce 1:1 ChatGPT Dots UI/GUI tokens, layout dimensions, and Framer Motion spring presets.
---
# UI 1:1 Design & Motion Rules
- Always import design tokens from `ui_design_system/globals_tailwind_v4.css` and spring presets from `ui_design_system/motion_presets.ts`.
- Preserve exact geometry: Left Rail `52px`, Right Profile Drawer `320px`, Character Picker Modal `416px`, Chat Stream max-width `720px`, Floating Composer max-width `680px`.
- Preserve exact bubble colors: Dot `#F2F2F7` (`#111111` text), User `#168BFF` (`#FFFFFF` text), primary pill CTA `#0D0D0D`, Dark OAuth Modal `#0D0D10`.
- Animate ONLY GPU-composited properties (`transform`, `opacity`) and wrap root layout in `<MotionConfig reducedMotion="user">`.
- Character Picker Modal MUST display a `420–520ms` skeleton shimmer before revealing the Custom 3D plush avatars with staggered `avatarPop` spring physics.
