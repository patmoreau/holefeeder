import { useState } from 'react';

const stored = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    return;
  }
};

export const useRememberedChoice = <T extends string | number>(key: string, restore: (value: string | null) => T) => {
  const [choice, setChoice] = useState(() => restore(stored(key)));

  const choose = (value: T) => {
    remember(key, String(value));
    setChoice(value);
  };

  return { choice: choice, choose: choose };
};
