"use client";

// Swipe a list row left to show an action behind it, like iOS Mail.
//
// - Phone only: swiping is a touch gesture. On a computer the same action is
//   on the item's own page.
// - A swipe starts only when the finger moves sideways more than up or down,
//   so the list still scrolls. Moving at all before a press-and-hold ends
//   cancels the hold, so a swipe never turns into a drag to reorder.
// - Let go past halfway and the row stays open; otherwise it springs back.
// - While a row is open, a tap on it or anywhere else closes it instead of
//   doing what the tap would usually do.

import { useEffect, useRef, useState } from "react";
import { tapFeedback } from "@/lib/native";

/** How far a row slides open, which is the action button's width. */
export const ACTION_WIDTH = 88;
/** Movement before deciding whether this is a swipe or a scroll. */
const DECIDE_PX = 8;

interface Gesture {
  id: string;
  startX: number;
  startY: number;
  /** Where the row was when the finger went down (0 or -ACTION_WIDTH). */
  base: number;
  mode: "pending" | "swipe" | "ignore";
  dx: number;
}

export function useSwipeActions(options: { disabled: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [live, setLive] = useState<{ id: string; x: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  /** Set right after a swipe, so the click that may follow does nothing. */
  const swallowClick = useRef(false);
  const disabled = useRef(options.disabled);
  useEffect(() => {
    disabled.current = options.disabled;
    // A press-and-hold drag closes any open row.
    if (options.disabled) {
      setOpenId(null);
      setLive(null);
      gesture.current = null;
    }
  }, [options.disabled]);

  // A touch or click outside the open row closes it, and does nothing else.
  useEffect(() => {
    if (!openId) return;
    const onDown = (e: Event) => {
      const row =
        e.target instanceof Element
          ? e.target.closest("[data-swipe-row]")
          : null;
      if (row?.getAttribute("data-swipe-row") === openId) return;
      setOpenId(null);
      swallowClick.current = true;
      setTimeout(() => (swallowClick.current = false), 400);
    };
    window.addEventListener("touchstart", onDown, { capture: true });
    window.addEventListener("mousedown", onDown, { capture: true });
    const onClick = (e: Event) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("click", onClick, { capture: true });
    return () => {
      window.removeEventListener("touchstart", onDown, { capture: true });
      window.removeEventListener("mousedown", onDown, { capture: true });
      // Leave the click guard briefly so the click from this same tap is
      // still caught after the row has closed.
      setTimeout(
        () => window.removeEventListener("click", onClick, { capture: true }),
        400,
      );
    };
  }, [openId]);

  /** How far left a row is moved, in pixels (0 or negative). */
  function offsetX(id: string): number {
    if (live?.id === id) return live.x;
    return openId === id ? -ACTION_WIDTH : 0;
  }

  function rowProps(id: string) {
    return {
      "data-swipe-row": id,
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0];
        if (e.touches.length !== 1 || !t || disabled.current) {
          gesture.current = null;
          return;
        }
        gesture.current = {
          id,
          startX: t.clientX,
          startY: t.clientY,
          base: openId === id ? -ACTION_WIDTH : 0,
          mode: "pending",
          dx: 0,
        };
      },
      onTouchMove: (e: React.TouchEvent) => {
        const g = gesture.current;
        const t = e.touches[0];
        if (!g || g.id !== id || !t || g.mode === "ignore") return;
        if (disabled.current) {
          g.mode = "ignore";
          setLive(null);
          return;
        }
        const dx = t.clientX - g.startX;
        const dy = t.clientY - g.startY;
        if (g.mode === "pending") {
          if (Math.abs(dx) < DECIDE_PX && Math.abs(dy) < DECIDE_PX) return;
          g.mode = Math.abs(dx) > Math.abs(dy) ? "swipe" : "ignore";
          if (g.mode === "ignore") return;
        }
        g.dx = dx;
        let x = g.base + dx;
        // Past the button's width the row follows the finger at a third of
        // the speed, and it never moves right of its resting place.
        if (x < -ACTION_WIDTH) x = -ACTION_WIDTH + (x + ACTION_WIDTH) / 3;
        if (x > 0) x = 0;
        setLive({ id, x });
      },
      onTouchEnd: () => finish(id),
      onTouchCancel: () => finish(id),
      onClickCapture: (e: React.MouseEvent) => {
        // The action button itself always works.
        if (
          e.target instanceof Element &&
          e.target.closest("[data-swipe-action]")
        )
          return;
        if (swallowClick.current || openId === id) {
          e.preventDefault();
          e.stopPropagation();
          swallowClick.current = false;
          if (openId === id) setOpenId(null);
        }
      },
    };
  }

  function finish(id: string) {
    const g = gesture.current;
    gesture.current = null;
    if (!g || g.id !== id || g.mode !== "swipe") return;
    const x = g.base + g.dx;
    setLive(null);
    const open = x < -ACTION_WIDTH / 2;
    if (open && g.base === 0) tapFeedback();
    setOpenId(open ? id : null);
    swallowClick.current = true;
    setTimeout(() => (swallowClick.current = false), 400);
  }

  return {
    openId,
    /** True while a finger is moving a row, so it should not animate. */
    swiping: (id: string) => live?.id === id,
    offsetX,
    rowProps,
    close: () => setOpenId(null),
  };
}
