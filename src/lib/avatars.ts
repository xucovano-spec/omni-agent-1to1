export interface AvatarPreset {
  id: string;
  label: string;
  group: "default" | "custom";
  baseFrom: string;
  baseTo: string;
  shadow: string;
  accent: string;
  eyeColor: string;
  shape: "round" | "cloud" | "square" | "drop" | "star";
  tagline: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "sky-dot",
    label: "Sky",
    group: "default",
    baseFrom: "#56B4FF",
    baseTo: "#168BFF",
    shadow: "#0B58B8",
    accent: "#B8E1FF",
    eyeColor: "#0D1626",
    shape: "round",
    tagline: "Calm default Dot",
  },
  {
    id: "coral-plush",
    label: "Coral",
    group: "default",
    baseFrom: "#FF8E72",
    baseTo: "#F24C3D",
    shadow: "#9E261E",
    accent: "#FFD1C4",
    eyeColor: "#1F1210",
    shape: "cloud",
    tagline: "Warm proactive helper",
  },
  {
    id: "mint-cube",
    label: "Mint",
    group: "default",
    baseFrom: "#59E39D",
    baseTo: "#1EA866",
    shadow: "#0F693E",
    accent: "#C8F9DE",
    eyeColor: "#0C2117",
    shape: "square",
    tagline: "Structured operator",
  },
  {
    id: "plum-drop",
    label: "Plum",
    group: "default",
    baseFrom: "#B68BFF",
    baseTo: "#7342E8",
    shadow: "#422096",
    accent: "#E3D4FF",
    eyeColor: "#180F2D",
    shape: "drop",
    tagline: "Deep research & writing",
  },
  {
    id: "butter-star",
    label: "Solar",
    group: "custom",
    baseFrom: "#FFE066",
    baseTo: "#F59E0B",
    shadow: "#A16207",
    accent: "#FFF3B0",
    eyeColor: "#261A04",
    shape: "star",
    tagline: "Morning brief buddy",
  },
  {
    id: "obsidian-core",
    label: "Onyx",
    group: "custom",
    baseFrom: "#4B5563",
    baseTo: "#111827",
    shadow: "#030712",
    accent: "#9CA3AF",
    eyeColor: "#60A5FA",
    shape: "round",
    tagline: "Security & code audits",
  },
  {
    id: "peach-berry",
    label: "Peach",
    group: "custom",
    baseFrom: "#FFB5C5",
    baseTo: "#EC4899",
    shadow: "#9D174D",
    accent: "#FFE4EB",
    eyeColor: "#27101C",
    shape: "cloud",
    tagline: "Scheduling & concierge",
  },
  {
    id: "teal-wave",
    label: "Teal",
    group: "custom",
    baseFrom: "#5EEAD4",
    baseTo: "#0D9488",
    shadow: "#115E59",
    accent: "#CCFBF1",
    eyeColor: "#0A2321",
    shape: "drop",
    tagline: "Browser automation pro",
  },
  {
    id: "indigo-box",
    label: "Indigo",
    group: "custom",
    baseFrom: "#818CF8",
    baseTo: "#4338CA",
    shadow: "#312E81",
    accent: "#E0E7FF",
    eyeColor: "#0F1028",
    shape: "square",
    tagline: "Grok Bot desktop box",
  },
];

export function getAvatarPreset(avatarId: string): AvatarPreset {
  return AVATAR_PRESETS.find((a) => a.id === avatarId) ?? AVATAR_PRESETS[0]!;
}
