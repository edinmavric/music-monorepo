import { create } from 'zustand';

type Toast = { id: number; message: string; tone: 'info' | 'error' };

type ToastState = {
  toast: Toast | null;
  show: (message: string, tone?: Toast['tone']) => void;
  dismiss: () => void;
};

let nextId = 1;
let timer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (message, tone = 'info') => {
    if (timer) clearTimeout(timer);
    const id = nextId++;
    set({ toast: { id, message, tone } });
    timer = setTimeout(() => set({ toast: null }), 3200);
  },
  dismiss: () => {
    if (timer) clearTimeout(timer);
    set({ toast: null });
  },
}));

export const toast = (message: string, tone: 'info' | 'error' = 'info') =>
  useToastStore.getState().show(message, tone);
