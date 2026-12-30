"use client";

import { motion } from "motion/react";
import { SPRINGS } from "@/lib/motion";
import { cn } from "@/lib/cn";

interface IOSSpringToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  color?: "green" | "blue";
  label?: string;
  disabled?: boolean;
}

export function IOSSpringToggle({
  checked,
  onChange,
  color = "green",
  label,
  disabled = false,
}: IOSSpringToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-[31px] w-[51px] shrink-0 cursor-pointer items-center rounded-full p-[2px] transition-colors duration-200 focus:outline-none disabled:opacity-50",
        checked
          ? color === "green"
            ? "bg-[#34c759]"
            : "bg-[#168bff]"
          : "bg-[#e5e5ea]"
      )}
    >
      <motion.span
        layout
        transition={SPRINGS.iosToggle}
        className="h-[27px] w-[27px] rounded-full bg-white"
        style={{
          boxShadow: "0 1px 3px rgba(0,0,0,0.18), 0 3px 8px rgba(0,0,0,0.08)",
          marginLeft: checked ? "auto" : 0,
        }}
        whileTap={{ width: 31 }}
      />
    </button>
  );
}
