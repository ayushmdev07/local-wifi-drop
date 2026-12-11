import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useDropSocket(serverUrl, sessionToken) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [dropHistory, setDropHistory] = useState([]);

  useEffect(() => {
    if (!serverUrl || !sessionToken) return;

    const socket = io(serverUrl, {
      auth: { token: sessionToken },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setConnectionError(null);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      setIsConnected(false);
      setConnectionError(error.message || 'Unable to reach PC server');
    });

    socket.on('history:init', (initialItems) => {
      if (Array.isArray(initialItems)) {
        setDropHistory(initialItems);
      }
    });

    socket.on('drop:new', (newItem) => {
      setDropHistory((previousItems) => {
        const alreadyExists = previousItems.some((item) => item.id === newItem.id);
        if (alreadyExists) return previousItems;
        return [newItem, ...previousItems].slice(0, 50);
      });
    });

    socket.on('history:cleared', () => {
      setDropHistory([]);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [serverUrl, sessionToken]);

  const sendClipboardText = useCallback((content) => {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        return reject(new Error('Not connected to PC server'));
      }

      socket.emit('clipboard:send', { content, sender: 'phone' }, (response) => {
        if (response?.ok) {
          resolve(response.item);
        } else {
          reject(new Error(response?.error || 'Failed to send clipboard'));
        }
      });
    });
  }, []);

  const pullPcClipboard = useCallback(() => {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        return reject(new Error('Not connected to PC server'));
      }

      socket.emit('clipboard:pull-pc', (response) => {
        if (response?.ok) {
          resolve(response.item);
        } else {
          reject(new Error(response?.error || 'PC clipboard is empty'));
        }
      });
    });
  }, []);

  const clearHistory = useCallback(() => {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        return reject(new Error('Not connected to PC server'));
      }

      socket.emit('history:clear', (response) => {
        if (response?.ok) {
          setDropHistory([]);
          resolve();
        } else {
          reject(new Error('Failed to clear history'));
        }
      });
    });
  }, []);

  return {
    isConnected,
    connectionError,
    dropHistory,
    sendClipboardText,
    pullPcClipboard,
    clearHistory,
  };
}