"use client";

import { useEffect, useRef, useState, type ElementType } from "react";
import { addHyphenation, breakLines, getLineText, prepare } from "fast-justify";
import { hyphenate } from "fast-justify/english";

type Set = { text: string; wordSpacing: number; letterSpacing: number; isLast: boolean }[];
const px = (v: string) => (v === "normal" ? 0 : parseFloat(v) || 0);

// Justified text with every break in the paragraph chosen together (fast-justify, TeX-style),
// hyphenated with TeX's US English patterns. Renders plain text until the browser can measure,
// then re-sets the lines whenever the column width changes. Screen readers get the plain text.
export default function Justify({ text, as: Tag = "p", className }: { text: string; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [lines, setLines] = useState<Set | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let lastWidth = -1;

    const layout = () => {
      const cs = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (width <= 0 || Math.abs(width - lastWidth) < 0.5) return;
      lastWidth = width;
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const baseLetter = px(cs.letterSpacing), baseWord = px(cs.wordSpacing);
      ctx.letterSpacing = `${baseLetter}px`;
      const measure = (s: string) => ctx.measureText(s).width;
      try {
        const prepared = addHyphenation(prepare(text, measure), hyphenate, measure);
        const { lines: out } = breakLines(prepared, width);
        // fast-justify returns spacing added to what was measured, so add it to the paragraph's own.
        setLines(out.map((l) => ({ text: getLineText(prepared, l), wordSpacing: baseWord + l.wordSpacing, letterSpacing: baseLetter + l.letterSpacing, isLast: l.isLast })));
      } catch {
        setLines(null); // fall back to the browser's own wrapping
      }
    };

    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(layout); };
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    document.fonts?.ready.then(() => { lastWidth = -1; schedule(); });
    return () => { ro.disconnect(); cancelAnimationFrame(frame); };
  }, [text]);

  return (
    <Tag ref={ref} className={`justify${className ? ` ${className}` : ""}`}>
      {lines ? (
        <>
          <span className="sr-only">{text}</span>
          {lines.map((l, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="justify-line"
              style={l.isLast ? undefined : { wordSpacing: `${l.wordSpacing}px`, letterSpacing: `${l.letterSpacing}px` }}
            >
              {l.text}
            </span>
          ))}
        </>
      ) : text}
    </Tag>
  );
}
