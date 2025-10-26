import { useState, useEffect, useCallback } from 'react';
import type { ApiLog } from '@shared/types';
import { isElectronAPIAvailable } from '../utils/electron-check';

export interface UseApiLogsReturn {
  apiLogs: ApiLog[];
  isLogPanelOpen: boolean;
  setIsLogPanelOpen: (value: boolean) => void;
  clearApiLogs: () => void;
}

/**
 * Custom hook for managing API logs and log panel state
 */
export function useApiLogs(): UseApiLogsReturn {
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([]);
  const [isLogPanelOpen, setIsLogPanelOpen] = useState(false);

  // Listen for API log events and maintain local log list
  useEffect(() => {
    if (!isElectronAPIAvailable()) return;

    const cleanupApi = window.electronAPI.api.onLog((log) => {
      setApiLogs((prevLogs) => [...prevLogs, log].slice(-200));
    });

    return () => {
      cleanupApi();
    };
  }, []);

  // Close API log panel on Escape key
  useEffect(() => {
    if (!isLogPanelOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLogPanelOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLogPanelOpen]);

  // Clear all API logs
  const clearApiLogs = useCallback(() => {
    setApiLogs([]);
  }, []);

  return {
    apiLogs,
    isLogPanelOpen,
    setIsLogPanelOpen,
    clearApiLogs,
  };
}
