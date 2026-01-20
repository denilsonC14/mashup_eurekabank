'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
  duration?: number;
}

export default function Toast({ 
  message, 
  type, 
  onClose, 
  duration = 4000 
}: ToastProps) {
  const closingRef = useRef(false);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

  useEffect(() => {
    const timer = setTimeout(handleClose, duration);
    return () => clearTimeout(timer);
  }, [duration, handleClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
    }
  };

  return (
    <div className={`toast toast-${type}`}>
      <div className="flex items-center gap-3">
        <span className="text-xl">{getIcon()}</span>
        <span>{message}</span>
        <button 
          onClick={handleClose}
          className="ml-4 hover:opacity-75"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

// Toast Container for managing multiple toasts
interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

// Singleton toast state - persists across renders
let globalToasts: ToastItem[] = [];
let globalListeners: Set<(toasts: ToastItem[]) => void> = new Set();
let toastIdCounter = 0;
let recentMessages: Map<string, number> = new Map();

function notifyListeners() {
  globalListeners.forEach(listener => listener([...globalToasts]));
}

function addToast(message: string, type: ToastItem['type']) {
  // Prevent duplicate messages within 2 seconds
  const key = `${type}:${message}`;
  const lastTime = recentMessages.get(key);
  const now = Date.now();
  
  if (lastTime && (now - lastTime) < 2000) {
    return; // Skip duplicate
  }
  
  recentMessages.set(key, now);
  
  // Clean old entries from recentMessages
  if (recentMessages.size > 50) {
    const cutoff = now - 5000;
    recentMessages.forEach((time, k) => {
      if (time < cutoff) recentMessages.delete(k);
    });
  }

  const id = toastIdCounter++;
  globalToasts = [...globalToasts, { id, message, type }];
  notifyListeners();

  // Auto-remove after duration
  setTimeout(() => removeToast(id), 4000);
}

function removeToast(id: number) {
  globalToasts = globalToasts.filter(t => t.id !== id);
  notifyListeners();
}

// Stable toast functions - these never change
export const toast = {
  success: (msg: string) => addToast(msg, 'success'),
  error: (msg: string) => addToast(msg, 'error'),
  warning: (msg: string) => addToast(msg, 'warning'),
  info: (msg: string) => addToast(msg, 'info'),
};

// Hook that returns stable references
export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>(globalToasts);

  useEffect(() => {
    // Subscribe to global toast state
    globalListeners.add(setToasts);
    return () => {
      globalListeners.delete(setToasts);
    };
  }, []);

  const ToastContainer = useCallback(() => (
    <div className="fixed bottom-4 right-4 space-y-2 z-50">
      {toasts.map((t) => (
        <Toast
          key={t.id}
          message={t.message}
          type={t.type}
          onClose={() => removeToast(t.id)}
        />
      ))}
    </div>
  ), [toasts]);

  // Return stable references
  return {
    success: toast.success,
    error: toast.error,
    warning: toast.warning,
    info: toast.info,
    ToastContainer,
  };
}
