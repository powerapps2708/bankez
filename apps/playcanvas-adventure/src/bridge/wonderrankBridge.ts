/** WonderRank ↔ PlayCanvas bridge. PlayCanvas never owns WonderRank auth. */

export type AdventureBridgeMessage =
  | { type: 'adventure.ready'; islandId: string }
  | { type: 'adventure.exit' }
  | { type: 'adventure.objective'; text: string }
  | { type: 'adventure.event'; code: string; payload?: Record<string, unknown> }
  | { type: 'adventure.error'; message: string }
  | { type: 'adventure.needBootstrap' };

export type WonderRankBootstrap = {
  userId?: string;
  displayName?: string;
  coins?: number;
  islandId: string;
  unlocked?: boolean;
  objective?: string;
  sessionToken?: string;
  /** Wonderland island save blob (per-user). */
  save?: Record<string, unknown> | null;
};

type RnWebView = { postMessage: (data: string) => void };

declare global {
  interface Window {
    ReactNativeWebView?: RnWebView;
    __applyWonderRankBootstrap?: (boot: Partial<WonderRankBootstrap>) => void;
  }
}

function readQuery(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

export function createWonderRankBridge() {
  const params = readQuery();
  const embedded = params.get('embedded') === '1';
  const islandId = params.get('island') || 'bellwater';
  const sessionToken = params.get('session') || undefined;

  let bootstrap: WonderRankBootstrap = {
    islandId,
    sessionToken,
    unlocked: true,
    objective: 'Gather wood, flowers, and grow your island.',
  };

  let bootstrapResolve: (() => void) | null = null;
  let bootstrapReady = !embedded;

  function post(message: AdventureBridgeMessage) {
    const payload = JSON.stringify(message);
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(payload);
      return;
    }
    if (embedded && window.parent && window.parent !== window) {
      window.parent.postMessage(message, '*');
    }
  }

  function applyBootstrap(next: Partial<WonderRankBootstrap>) {
    bootstrap = { ...bootstrap, ...next, islandId: next.islandId || bootstrap.islandId };
    if (bootstrap.objective) {
      const el = document.getElementById('objective');
      if (el) el.textContent = bootstrap.objective;
      post({ type: 'adventure.objective', text: bootstrap.objective });
    }
    bootstrapReady = true;
    bootstrapResolve?.();
    bootstrapResolve = null;
  }

  function onHostMessage(event: MessageEvent) {
    const data = event.data;
    if (!data) return;
    let msg = data;
    if (typeof data === 'string') {
      try {
        msg = JSON.parse(data);
      } catch {
        return;
      }
    }
    if (typeof msg !== 'object' || !msg) return;
    if ((msg as { type?: string }).type === 'adventure.bootstrap') {
      applyBootstrap((msg as { bootstrap?: Partial<WonderRankBootstrap> }).bootstrap ?? {});
    }
  }

  window.addEventListener('message', onHostMessage);
  window.__applyWonderRankBootstrap = (boot) => applyBootstrap(boot);

  if (embedded) {
    document.body.classList.add('embedded');
  }

  return {
    embedded,
    islandId,
    getBootstrap: () => bootstrap,
    applyBootstrap,
    post,
    ready() {
      post({ type: 'adventure.ready', islandId });
    },
    error(message: string) {
      post({ type: 'adventure.error', message });
    },
    event(code: string, payload?: Record<string, unknown>) {
      post({ type: 'adventure.event', code, payload });
    },
    setObjective(text: string) {
      applyBootstrap({ objective: text });
    },
    /** Ask WonderRank host for userId + save; resolves when bootstrap arrives or timeout. */
    async waitForBootstrap(timeoutMs = 1800) {
      if (bootstrapReady) return bootstrap;
      post({ type: 'adventure.needBootstrap' });
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(() => {
          bootstrapReady = true;
          bootstrapResolve = null;
          resolve();
        }, timeoutMs);
        bootstrapResolve = () => {
          window.clearTimeout(timer);
          resolve();
        };
      });
      return bootstrap;
    },
  };
}

export type WonderRankBridge = ReturnType<typeof createWonderRankBridge>;
