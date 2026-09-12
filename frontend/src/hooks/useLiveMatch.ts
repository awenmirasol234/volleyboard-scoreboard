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

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const scheduleReconnect = () => {
      if (closedManuallyRef.current) return;
      const jitter = Math.random() * 500;
      const delay = Math.min(10000, 1000 * Math.pow(2, attemptRef.current) + jitter);
      attemptRef.current += 1;
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        connect();
      }, delay);
    };

    const connect = () => {
      if (closedManuallyRef.current) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const query = match ? `matchId=${encodeURIComponent(match.id)}` : '';
      const socket = new WebSocket(`${protocol}//${window.location.host}/ws${query ? `?${query}` : ''}`);
      socketRef.current = socket;

      socket.onopen = () => {
        attemptRef.current = 0;
        clearTimer();
        onStatusRef.current?.(true);
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data as string) as { type: string; match: MatchRecord };
          if (message.type === 'MATCH_STATE') onMatchRef.current?.(message.match);
        } catch {
          // ignore malformed messages
        }
      };

      socket.onerror = () => {
        onStatusRef.current?.(false);
        try {
          socket.close();
        } catch {
          // ignore
        }
      };

      socket.onclose = () => {
        onStatusRef.current?.(false);
        if (!closedManuallyRef.current) scheduleReconnect();
      };
    };

    connect();

    const handleOnline = () => {
      clearTimer();
      attemptRef.current = 0;
      try {
        socketRef.current?.close();
      } catch {
        // ignore
      }
      // onclose will schedule reconnect; also attempt immediate reconnect if socket already closed
      if (!socketRef.current || socketRef.current.readyState === WebSocket.CLOSED) {
        connect();
      }
    };

    const handleOffline = () => {
      onStatusRef.current?.(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && !closedManuallyRef.current) {
        const sock = socketRef.current;
        const isOpen = sock !== null && sock.readyState === WebSocket.OPEN;
        if (!isOpen) {
          clearTimer();
          attemptRef.current = 0;
          try {
            if (sock && sock.readyState !== WebSocket.CLOSED) sock.close();
          } catch {
            // ignore
          }
          if (!socketRef.current || socketRef.current.readyState === WebSocket.CLOSED) {
            connect();
          }
          // if socket is CLOSING/CONNECTING, onclose will trigger scheduleReconnect with reset attempt ( ~1s delay )
        }
      }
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
      try {
        socketRef.current?.close();
      } catch {
        // ignore
      }
    };
  }, [match?.id]);
}
