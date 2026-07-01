import { useEffect } from "react";

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.classList.add("is-scroll-locked");
    return () => {
      document.body.classList.remove("is-scroll-locked");
      document.body.style.overflow = prev;
    };
  }, [locked]);
}
