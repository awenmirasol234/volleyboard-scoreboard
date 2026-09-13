import { useEffect, useRef } from 'react';
import type { MatchRecord } from '@volley/shared';

export function useLiveMatch(
  match: MatchRecord | null,
  onMatch?: (next: MatchRecord) => void,
  onStatus?: (connected: boolean) => void,
) {
  const attemptRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const closedManuallyRef = useRef(false);
  const onMatchRef = useRef(onMatch);
  const onStatusRef = useRef(onStatus);
  onMatchRef.current = onMatch;
  onStatusRef.current = onStatus;

  useEffect(() => {
    closedManuallyRef.current = false;
    attemptRef.current = 0;

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const scheduleReconnect = () => {
      if (closedManuallyRef.current || timerRef.current !== null) return;
      const jitter = Math.random() * 500;
      const delay = Math.min(10000, 1000 * Math.pow(2, attemptRef.current) + jitter);
      attemptRef.current += 1;
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        connect();
      }, delay);
    };

    const connect = () => {
      if (closedManuallyRef.current) return;
      const currentSocket = socketRef.current;
      if (currentSocket) {
        if (currentSocket.readyState === WebSocket.OPEN || currentSocket.readyState === WebSocket.CONNECTING) return;
        if (currentSocket.readyState === WebSocket.CLOSING) return;
        socketRef.current = null;
      }

      clearTimer();
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const query = match ? `matchId=${encodeURIComponent(match.id)}` : '';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws${query ? `?${query}` : ''}`);
      socketRef.current = socket;
      const isCurrentSocket = () => socketRef.current === socket && !closedManuallyRef.current;

      socket.onopen = () => {
        if (!isCurrentSocket()) return;
        attemptRef.current = 0;
        clearTimer();
        onStatusRef.current?.(true);
      };

      socket.onmessage = (event) => {
        if (!isCurrentSocket()) return;
        try {
          const message = JSON.parse(event.data as string) as { type?: string; match?: MatchRecord };
          if (message.type !== 'MATCH_STATE' || !message.match) return;
          if (match && message.match.id !== match.id) return;
          onMatchRef.current?.(message.match);
        } catch {
          // Ignore malformed messages and let the connection continue.
        }
      };

      socket.onerror = () => {
        if (!isCurrentSocket()) return;
        onStatusRef.current?.(false);
        try {
          socket.close();
        } catch {
          // The close event will schedule the next attempt.
        }
      };

      socket.onclose = () => {
        if (socketRef.current !== socket) return;
        socketRef.current = null;
        onStatusRef.current?.(false);
        if (!closedManuallyRef.current) scheduleReconnect();
      };
    };

    connect();

    const handleOnline = () => {
      if (closedManuallyRef.current) return;
      clearTimer();
      attemptRef.current = 0;
      const socket = socketRef.current;
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.CLOSING)) {
        try {
          socket.close();
        } catch {
          // The close event will reconnect when available.
        }
        return;
      }
      connect();
    };

    const handleOffline = () => onStatusRef.current?.(false);

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible' || closedManuallyRef.current) return;
      const socket = socketRef.current;
      const isOpen = socket !== null && socket.readyState === WebSocket.OPEN;
      if (isOpen) return;

      clearTimer();
      attemptRef.current = 0;
      if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.CLOSING)) {
        try {
          socket.close();
        } catch {
          // The close event will reconnect when available.
        }
        return;
      }
      connect();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      closedManuallyRef.current = true;
      clearTimer();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      const socket = socketRef.current;
      socketRef.current = null;
      try {
        socket?.close();
      } catch {
        // Cleanup should remain safe during unmount.
      }
    };
  }, [match?.id]);
}
