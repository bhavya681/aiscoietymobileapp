import { create } from "zustand";

export type ToastTone = "success" | "error" | "warning" | "info";

export type Toast = {
  id: string;
  title?: string;
  message: string;
  tone: ToastTone;
  duration?: number;
};

type ToastState = {
  toasts: Toast[];
  add: (toast: Omit<Toast, "id">) => void;
  remove: (id: string) => void;
};

let nextId = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  add: (toast) => {
    const id = String(++nextId);
    const duration = toast.duration ?? 4000;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },

  remove: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  const add = useToastStore((state) => state.add);
  const remove = useToastStore((state) => state.remove);
  return { add, remove };
}
