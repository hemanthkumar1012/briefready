"use client";

import { useEffect } from "react";

export function useKeyboardShortcut(
  key: string,
  callback: () => void,
  enabled = true,
  requireModifier = true,
) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modifierPressed = event.ctrlKey || event.metaKey;
      if (
        event.key.toLowerCase() === key.toLowerCase() &&
        (requireModifier ? modifierPressed : true) &&
        enabled
      ) {
        event.preventDefault();
        callback();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [callback, enabled, key, requireModifier]);
}
