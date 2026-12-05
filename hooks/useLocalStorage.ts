"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  parse?: (value: unknown) => T | null,
): [T, Dispatch<SetStateAction<T>>, () => void, string | null] {
  const [value, setValue] = useState(initialValue);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null) {
        const decoded: unknown = JSON.parse(saved);
        const parsed = parse ? parse(decoded) : (decoded as T);
        if (parsed !== null) setValue(parsed);
        else
          setStorageError("Your saved brief could not be read. You can continue with a new brief.");
      }
    } catch {
      setStorageError("Your saved brief could not be read. You can continue with a new brief.");
    } finally {
      setLoaded(true);
    }
  }, [key, parse]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      setStorageError(
        "Changes could not be saved in this browser. Copy your brief before closing this page.",
      );
    }
  }, [key, loaded, value]);

  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      setStorageError("Your saved brief could not be cleared from this browser.");
    }
    setValue(initialValue);
  };

  return [value, setValue, clear, storageError];
}
