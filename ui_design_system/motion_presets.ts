import type { Transition } from "motion/react";

export const SPRINGS = {
  /** Rail active pill, segmented tabs (Activity|Customize, Chat|Work), Ask|Auto|Block */
  snappyPill: { type: "spring", stiffness: 520, damping: 36, mass: 0.7 } satisfies Transition,

  /** iOS spring toggles (Step 2 Google Apps Connect & Drawer mini-toggles) */
  iosToggle: { type: "spring", stiffness: 580, damping: 32, mass: 0.65 } satisfies Transition,

  /** Message bubble entry (new Dot/User messages sliding up from composer) */
  bubbleEnter: { type: "spring", stiffness: 420, damping: 30, mass: 0.8 } satisfies Transition,

  /** Right 320px slide-over Profile Drawer open/close */
  drawerSlide: { type: "spring", stiffness: 360, damping: 34, mass: 0.9 } satisfies Transition,

  /** 416px Character Picker, Add MCP Server, Dark OAuth Consent Modal */
  modalPop: { type: "spring", stiffness: 440, damping: 32, mass: 0.75 } satisfies Transition,

  /** Staggered 3D plush avatar tiles after 420-520ms skeleton shimmer clears */
  avatarPop: { type: "spring", stiffness: 380, damping: 22, mass: 0.75 } satisfies Transition,

  /** HITL Approval Card button-to-locked-badge morph */
  hitlLock: { type: "spring", stiffness: 480, damping: 28, mass: 0.7 } satisfies Transition,

  /** Gentle ambient 3D mascot breathing / hover tilt settle */
  mascotSoft: { type: "spring", stiffness: 200, damping: 24, mass: 1.1 } satisfies Transition,
} as const;

export const STAGGER = {
  avatarGrid: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.03 } },
  },
  avatarItem: {
    hidden: { opacity: 0, scale: 0.86, y: 8 },
    visible: { opacity: 1, scale: 1, y: 0, transition: SPRINGS.avatarPop },
  },
} as const;
