"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, X } from "lucide-react";
import { AVATAR_PRESETS } from "@/lib/avatars";
import { SPRINGS, STAGGER } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useDotsStore } from "@/store/useDotsStore";
import { DotAvatar3D } from "@/components/primitives/DotAvatar3D";

const COLOR_SWATCHES = [
  { id: "sky-dot", color: "#168BFF", label: "Sky" },
  { id: "coral-plush", color: "#F24C3D", label: "Coral" },
  { id: "mint-cube", color: "#1EA866", label: "Mint" },
  { id: "plum-drop", color: "#7342E8", label: "Plum" },
  { id: "butter-star", color: "#F59E0B", label: "Solar" },
  { id: "peach-berry", color: "#EC4899", label: "Peach" },
];

export function CharacterPickerModal() {
  const open = useDotsStore((s) => s.charModalOpen);
  const dot = useDotsStore((s) => s.dot);

  return (
    <AnimatePresence>
      {open && <CharacterPickerDialog key={`${dot.avatarId}:${dot.name}`} />}
    </AnimatePresence>
  );
}

function CharacterPickerDialog() {
  const setOpen = useDotsStore((s) => s.setCharModalOpen);
  const dot = useDotsStore((s) => s.dot);
  const setDot = useDotsStore((s) => s.setDot);
  const showToast = useDotsStore((s) => s.showToast);

  const [selectedId, setSelectedId] = useState(dot.avatarId);
  const [nameInput, setNameInput] = useState(dot.name);
  const [loadingSkeleton, setLoadingSkeleton] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoadingSkeleton(false), 460);
    return () => clearTimeout(timer);
  }, []);

  const handleSave = async () => {
    const trimmed = nameInput.trim() || "Jarvis";
    // 0ms live sync across Rail, Header, Drawer, and Modal
    setDot({ avatarId: selectedId, name: trimmed });
    setOpen(false);
    await fetch(`/api/dots/${dot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarId: selectedId, name: trimmed }),
    });
    showToast(`Saved ${trimmed}'s new look`);
  };

  const defaultAvatars = AVATAR_PRESETS.filter((a) => a.group === "default");
  const customAvatars = AVATAR_PRESETS.filter((a) => a.group === "custom");

  return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={SPRINGS.modalPop}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[416px] sm:max-w-[660px] rounded-[24px] bg-white border border-[#e5e5ea] overflow-hidden grid grid-cols-1 sm:grid-cols-12"
            style={{ boxShadow: "0 12px 40px rgba(0,0,0,0.14), 0 2px 8px rgba(0,0,0,0.06)" }}
            role="dialog"
            aria-label="Customize your dot"
          >
            {/* Left Picker Pane */}
            <div className="sm:col-span-7 p-5 space-y-4 border-b sm:border-b-0 sm:border-r border-[#e5e5ea]">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#111111]">Customize your dot</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="sm:hidden rounded-lg p-1 text-[#6e6e73] hover:bg-[#f2f2f7]"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Colors row (inspired by UI reference) */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#6e6e73]">Colors</span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setSelectedId(sw.id)}
                      aria-label={sw.label}
                      className={cn(
                        "h-9 w-9 rounded-full p-2 transition cursor-pointer flex items-center justify-center",
                        selectedId === sw.id ? "ring-2 ring-offset-2 ring-[#0d0d0d]" : "hover:scale-105"
                      )}
                      style={{ backgroundColor: sw.color }}
                    >
                      <span className="h-3 w-3 rounded-full bg-white" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Characters row */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#6e6e73]">Characters</span>
                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedId("sky-dot")}
                    className="flex h-14 items-center justify-center rounded-2xl border border-dashed border-[#d1d1d6] bg-[#f9f9fb] text-[#6e6e73] hover:bg-[#f2f2f7] transition cursor-pointer"
                    title="Reset default"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  {defaultAvatars.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setSelectedId(av.id)}
                      className={cn(
                        "flex h-14 items-center justify-center rounded-2xl border transition cursor-pointer",
                        selectedId === av.id
                          ? "border-[#0d0d0d] bg-[#f5f5f7] shadow-xs"
                          : "border-transparent hover:bg-[#f9f9fb]"
                      )}
                      title={av.label}
                    >
                      <DotAvatar3D avatarId={av.id} size={40} blink={false} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom 3D Plush Pets row with 460ms skeleton shimmer -> staggered pop */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-[#6e6e73]">Custom 3D Plush</span>
                {loadingSkeleton ? (
                  <div className="grid grid-cols-5 gap-2">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-14 rounded-2xl skeleton-circle" />
                    ))}
                  </div>
                ) : (
                  <motion.div
                    variants={STAGGER.avatarGrid}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-5 gap-2"
                  >
                    {customAvatars.map((av) => (
                      <motion.button
                        key={av.id}
                        variants={STAGGER.avatarItem}
                        type="button"
                        onClick={() => setSelectedId(av.id)}
                        className={cn(
                          "flex h-14 items-center justify-center rounded-2xl border transition cursor-pointer",
                          selectedId === av.id
                            ? "border-[#0d0d0d] bg-[#f5f5f7] shadow-xs"
                            : "border-transparent hover:bg-[#f9f9fb]"
                        )}
                        title={av.label}
                      >
                        <DotAvatar3D avatarId={av.id} size={40} blink={false} />
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </div>
            </div>

            {/* Right Live Preview Pane (matching reference "Customize your dot") */}
            <div className="sm:col-span-5 relative p-5 flex flex-col items-center justify-between gap-5 bg-[#fafafa]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="hidden sm:flex absolute top-3.5 right-3.5 rounded-lg p-1 text-[#6e6e73] hover:bg-[#e5e5ea]/60 transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>

              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={24}
                aria-label="Dot name"
                className="mt-4 w-full rounded-2xl border border-[#e5e5ea] bg-white px-4 py-2.5 text-center text-xl font-bold text-[#111111] focus:border-[#168bff] focus:outline-none"
              />

              <motion.div
                key={selectedId}
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRINGS.avatarPop}
                className="py-2"
              >
                <DotAvatar3D avatarId={selectedId} size={112} floating blink />
              </motion.div>

              <button
                type="button"
                onClick={handleSave}
                className="w-full rounded-full bg-[#0d0d0d] py-2.5 text-sm font-semibold text-white hover:opacity-90 transition cursor-pointer"
              >
                Save
              </button>
            </div>
          </motion.div>
        </motion.div>
  );
}
