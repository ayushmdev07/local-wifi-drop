import crypto from 'crypto';
import clipboardy from 'clipboardy';

const MAX_HISTORY_ITEMS = 50;

export function registerSyncHandlers(io, dropHistory) {
  io.on('connection', (socket) => {
    console.log(`[Socket] Device paired: ${socket.id}`);

    // Send recent session drops immediately on connect
    socket.emit('history:init', dropHistory);

    // Phone -> PC clipboard push
    socket.on('clipboard:send', async (payload, ack) => {
      try {
        const textContent = payload?.content?.trim();
        if (!textContent) {
          return ack?.({ ok: false, error: 'Clipboard text is empty' });
        }

        await clipboardy.write(textContent);

        const textItem = {
          id: crypto.randomUUID(),
          type: 'text',
          content: textContent,
          sender: payload?.sender || 'phone',
          createdAt: new Date().toISOString(),
        };

        dropHistory.unshift(textItem);
        if (dropHistory.length > MAX_HISTORY_ITEMS) {
          dropHistory.pop();
        }

        io.emit('drop:new', textItem);
        console.log(`[Clipboard] Copied to PC (${textContent.length} chars)`);

        ack?.({ ok: true, item: textItem });
      } catch (error) {
        console.error('[Clipboard] Write failed:', error.message);
        ack?.({ ok: false, error: 'Failed to write to PC clipboard' });
      }
    });

    // PC -> Phone clipboard pull (phone requests whatever is currently copied on PC)
    socket.on('clipboard:pull-pc', async (ack) => {
      try {
        const pcClipboardText = (await clipboardy.read())?.trim();
        if (!pcClipboardText) {
          return ack?.({ ok: false, error: 'PC clipboard is empty' });
        }

        const textItem = {
          id: crypto.randomUUID(),
          type: 'text',
          content: pcClipboardText,
          sender: 'pc',
          createdAt: new Date().toISOString(),
        };

        dropHistory.unshift(textItem);
        if (dropHistory.length > MAX_HISTORY_ITEMS) {
          dropHistory.pop();
        }

        io.emit('drop:new', textItem);
        console.log(`[Clipboard] Sent PC clipboard to phone (${pcClipboardText.length} chars)`);

        ack?.({ ok: true, item: textItem });
      } catch (error) {
        console.error('[Clipboard] Read failed:', error.message);
        ack?.({ ok: false, error: 'Failed to read PC clipboard' });
      }
    });

    // Clear session history across all connected devices (keeps saved files on disk)
    socket.on('history:clear', (ack) => {
      dropHistory.length = 0;
      io.emit('history:cleared');
      console.log('[History] Cleared by client');
      ack?.({ ok: true });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Device disconnected: ${socket.id}`);
    });
  });
}