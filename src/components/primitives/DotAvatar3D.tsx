"use client";

import { getAvatarPreset } from "@/lib/avatars";
import { cn } from "@/lib/cn";

interface DotAvatar3DProps {
  avatarId: string;
  size?: number;
  floating?: boolean;
  blink?: boolean;
  className?: string;
}

export function DotAvatar3D({
  avatarId,
  size = 44,
  floating = false,
  blink = true,
  className,
}: DotAvatar3DProps) {
  const preset = getAvatarPreset(avatarId);
  const gradId = `dot-grad-${preset.id}-${size}`;
  const shineId = `dot-shine-${preset.id}-${size}`;

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center shrink-0 select-none",
        floating && "anim-mascot-float",
        className
      )}
      style={{ width: size, height: size }}
      aria-label={`${preset.label} mascot`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={gradId} cx="32%" cy="26%" r="72%">
            <stop offset="0%" stopColor={preset.accent} />
            <stop offset="32%" stopColor={preset.baseFrom} />
            <stop offset="85%" stopColor={preset.baseTo} />
            <stop offset="100%" stopColor={preset.shadow} />
          </radialGradient>
          <radialGradient id={shineId} cx="35%" cy="22%" r="36%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="40" cy="72" rx="22" ry="5" fill={preset.shadow} fillOpacity="0.18" />

        {preset.shape === "square" && (
          <rect x="10" y="10" width="60" height="60" rx="20" fill={`url(#${gradId})`} />
        )}
        {preset.shape === "cloud" && (
          <path
            d="M40 8C53 8 62 15 66 25C72 30 74 42 69 52C65 62 56 69 40 69C24 69 15 62 11 52C6 42 8 30 14 25C18 15 27 8 40 8Z"
            fill={`url(#${gradId})`}
          />
        )}
        {preset.shape === "drop" && (
          <path
            d="M40 6C50 20 69 32 69 48C69 62 56 71 40 71C24 71 11 62 11 48C11 32 30 20 40 6Z"
            fill={`url(#${gradId})`}
          />
        )}
        {preset.shape === "star" && (
          <path
            d="M40 7C46 7 49 17 55 20C61 23 70 22 72 28C74 34 67 41 66 47C65 54 70 62 65 66C60 70 50 65 40 65C30 65 20 70 15 66C10 62 15 54 14 47C13 41 6 34 8 28C10 22 19 23 25 20C31 17 34 7 40 7Z"
            fill={`url(#${gradId})`}
          />
        )}
        {preset.shape === "round" && (
          <circle cx="40" cy="40" r="30" fill={`url(#${gradId})`} />
        )}

        <ellipse cx="32" cy="24" rx="18" ry="11" fill={`url(#${shineId})`} />

        <g className={blink ? "anim-eye-blink" : undefined}>
          <ellipse cx="30" cy="41" rx="4.2" ry="5.6" fill={preset.eyeColor} />
          <ellipse cx="50" cy="41" rx="4.2" ry="5.6" fill={preset.eyeColor} />
          <circle cx="28.6" cy="39" r="1.5" fill="#FFFFFF" fillOpacity="0.9" />
          <circle cx="48.6" cy="39" r="1.5" fill="#FFFFFF" fillOpacity="0.9" />
        </g>

        <path
          d="M34 50.5C36.8 53 43.2 53 46 50.5"
          stroke={preset.eyeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
      </svg>
    </div>
  );
}
