"use client";

import { sanitizeAgentText } from "@/lib/agent/format";

interface FormattedMessageBodyProps {
  content: string;
  isUser: boolean;
}

/**
 * Renders assistant & user chat copy with zero raw markdown asterisks.
 * Converts • bullets into crisp dotted rows and numbered items (1. Title – Detail)
 * into clean pill-badged rows.
 */
export function FormattedMessageBody({ content, isUser }: FormattedMessageBodyProps) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words leading-[1.48]">{content}</p>;
  }

  const clean = sanitizeAgentText(content);
  const lines = clean.split("\n");

  return (
    <div className="space-y-1.5 leading-[1.52]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }

        // • Bullet row
        if (line.startsWith("• ")) {
          const body = line.slice(2).trim();
          const dashSplit = body.match(/^([^–—:]{2,36})\s[–—]\s(.+)$/);
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-0.5">
              <span className="mt-[7px] h-[6px] w-[6px] shrink-0 rounded-full bg-[#168bff] shadow-[0_0_0_3px_rgba(22,139,255,0.12)]" />
              <div className="min-w-0 flex-1 break-words">
                {dashSplit ? (
                  <>
                    <span className="font-semibold text-[#0f0f12]">{dashSplit[1]}</span>
                    <span className="text-[#8e8e93]"> — </span>
                    <span className="text-[#2c2c32]">{dashSplit[2]}</span>
                  </>
                ) : (
                  <span className="text-[#1d1d22]">{body}</span>
                )}
              </div>
            </div>
          );
        }

        // Numbered item row (e.g. "1. Email – Send the December invoice...")
        const numMatch = line.match(/^(\d{1,2})\.\s+(.+)$/);
        if (numMatch && numMatch[1] && numMatch[2]) {
          const num = numMatch[1];
          const rest = numMatch[2];
          const dashSplit = rest.match(/^([^–—:]{2,42})\s*[–—:]\s+(.+)$/);
          return (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-2xl bg-white/80 px-3 py-2 border border-black/[0.045] shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[10.5px] font-bold text-[#168bff] ring-1 ring-[#dbeafe]">
                {num}
              </span>
              <div className="min-w-0 flex-1 break-words text-[13.5px]">
                {dashSplit ? (
                  <>
                    <span className="font-semibold text-[#0f0f12]">{dashSplit[1]}</span>
                    <span className="text-[#8e8e93]"> — </span>
                    <span className="text-[#3a3a42]">{dashSplit[2]}</span>
                  </>
                ) : (
                  <span className="text-[#1d1d22]">{rest}</span>
                )}
              </div>
            </div>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-wrap break-words text-[#111116]">
            {line}
          </p>
        );
      })}
    </div>
  );
}
