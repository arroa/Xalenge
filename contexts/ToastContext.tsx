"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import Toast, { ToastType } from "@/components/Toast";

interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{
    isVisible: boolean;
    message: string;
    type: ToastType;
    duration: number;
  }>({
    isVisible: false,
    message: "",
    type: "info",
    duration: 3000,
  });

  const showToast = (message: string, type: ToastType = "info", duration: number = 3000) => {
    setToast({
      isVisible: true,
      message,
      type,
      duration,
    });
  };

  const hideToast = () => {
    setToast((prev) => ({ ...prev, isVisible: false }));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toast
        isVisible={toast.isVisible}
        message={toast.message}
        type={toast.type}
        duration={toast.duration}
        onClose={hideToast}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

