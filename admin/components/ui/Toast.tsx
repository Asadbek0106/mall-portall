"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Tone = "success" | "danger" | "info";
type Toast = { id: number; tone: Tone; text: string };

const ToastContext = createContext<(tone: Tone, text: string) => void>(() => {});

/** Short messages after an action ("Saqlandi."). Errors stay until closed; others go away after 5 s. */
export function ToastProvider({ children, closeLabel }: { children: ReactNode; closeLabel: string }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);
  const show = useCallback(
    (tone: Tone, text: string) => {
      const id = Date.now() + Math.random();
      setToasts((all) => [...all.slice(-2), { id, tone, text }]); // at most 3 on screen
      if (tone !== "danger") setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Polite for success/info, assertive (role=alert) for errors. The list is always in the page,
          so screen readers notice what is added to it. */}
      <ol className="toasts" aria-live="polite">
        {toasts.map((toast) => (
          <li key={toast.id} className={`toast toast--${toast.tone}`} role={toast.tone === "danger" ? "alert" : "status"}>
            <p className="toast__text">{toast.text}</p>
            <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label={closeLabel} onClick={() => dismiss(toast.id)}>
              ×
            </button>
          </li>
        ))}
      </ol>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
