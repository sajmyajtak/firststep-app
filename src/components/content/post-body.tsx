import { Fragment } from "react";
import { cn } from "@/lib/utils";

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

function linkify(text: string) {
  const parts = text.split(URL_RE);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" className="text-brand underline-offset-2 hover:underline">
        {part}
      </a>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/** Renders plain-text post bodies: paragraphs, line breaks and links. */
export function PostBody({ text, className }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());
  return (
    <div className={cn("prose-post text-[15px] leading-relaxed text-fg/90", className)}>
      {paragraphs.map((p, i) => (
        <p key={i} className="break-words whitespace-pre-line">
          {linkify(p)}
        </p>
      ))}
    </div>
  );
}
