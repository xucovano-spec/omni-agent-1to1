# 02 — 1:1 Frontend UI/GUI & Animation Architecture (`src/`)

## ზუსტი `src/` სტრუქტურა
```text
src/
├── app/
│   ├── layout.tsx                        # Inter/SF font + <MotionConfig reducedMotion="user">
│   ├── globals.css                       # ui_design_system/globals_tailwind_v4.css
│   ├── page.tsx                          # Chat | Work Home Screen
│   ├── onboarding/page.tsx               # 3-Step Onboarding Wizard
│   ├── dots/[dotId]/page.tsx             # Main Dot Chat + Right 320px Profile Drawer
│   ├── settings/personalization/page.tsx # Custom Instructions & Autonomy Policy Matrix
│   └── plugins/page.tsx                  # Plugins Directory + Add Custom MCP + Dark OAuth Modal
├── components/
│   ├── shell/          (AppShell, CollapsedRail 52px, RailTooltip)
│   ├── onboarding/     (OnboardingShell, StepMeetDot, FloatingThoughtBubble, StepGoogleConnect, OrbitingIconRing, IOSSpringToggle, StepComputeEnv)
│   ├── workspace/      (DotWorkspace, StickyAvatarHeader, LiveShimmerStatus, MessageList, MessageBubble, ReplyQuoteHeader, RepliesCounterPill, HitlApprovalCard, LockedStateBadge, FloatingPillComposer)
│   ├── drawer/         (ProfileDrawer 320px, DrawerTabBar, ActivityTabPanel, CustomizeTabPanel, IntegrationsMiniList, ContactInfoBlock)
│   ├── modals/         (CharacterPickerModal 416px, CharacterSkeletonGrid, PlushAvatarTile, AddMcpServerModal, DarkOAuthConsentModal #0D0D10)
│   ├── settings/       (PersonalizationView, GuardrailsEditor, AutonomyPolicyMatrix)
│   ├── plugins/        (PluginsDirectory, PluginCard, McpHeaderControls)
│   ├── home/           (HomeScreen, ModeSegmentedSwitch, DotHeroCard, QuickStarterGrid, RecentThreadsList)
│   └── primitives/     (DotAvatar3D, ShimmerBlock, ModalPortal, Button)
├── lib/
│   ├── motion.ts       # Copy from ui_design_system/motion_presets.ts
│   └── cn.ts
└── store/
    └── useDotsStore.ts # Zustand Single Source of Truth (0ms sync across Rail, Header, Drawer, Modal)
```

## მიკრო-ინტერაქციებისა და ანიმაციების კონტრაქტი
1. **Left Rail Active Pill:** `layoutId="rail-active-bg"`, `SPRINGS.snappyPill` (`stiffness: 520, damping: 36, mass: 0.7`).
2. **Onboarding Step Slide:** `AnimatePresence mode="wait"`, `x: direction * 36 -> 0`, `SPRINGS.drawerSlide`.
3. **Orbiting Google Icons:** გარე რგოლი ბრუნავს `360deg / 28s linear infinite`, შიდა აიქონები საპირისპიროდ `-360deg`, რომ ყოველთვის სწორად იდგნენ.
4. **iOS Spring Toggle:** `51×31px` (`#34C759` ან `#168BFF`), თეთრი ბურთულა დაჭერისას იწელება `27px -> 31px`, გადასვლა `SPRINGS.iosToggle`.
5. **Sticky Top Fade Mask:** `h-[112px]`, `bg-gradient-to-b from-white via-white/90 to-transparent` — მესიჯები რბილად ქრება ცენტრირებული 3D ავატარის ქვეშ.
6. **Live Shimmer Status:** `200%` გრადიენტული ბზინვა (`#6E6E73 → #111111 → #6E6E73`, `1.8s linear infinite`).
7. **HITL Approval Card Lock:** დაკლიკებისთანავე ღილაკები იბლოკება (`disabled`), არჩეული ოფცია მონიშნულია `✓`-ით და გადადის `LockedStateBadge`-ში `SPRINGS.hitlLock`-ით.
8. **Character Picker Modal (416px):** გახსნისას `420–520ms` `CharacterSkeletonGrid`, შემდეგ `STAGGER.avatarGrid` (`40ms` კასკადი) `SPRINGS.avatarPop`-ით; ავატარის/სახელის შეცვლა მყისიერად აისახება Rail-ზე, Header-ზე და Drawer-ზე.
9. **Dark OAuth Consent Modal (`#0D0D10`):** სპეციალური მუქი პოლარობა + `bg-black/65 backdrop-blur-md` უსაფრთხოების ზღვრის გამოსაკვეთად.
