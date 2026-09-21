import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adventurePlayUrl, bellwaterAdventureStatusUrl } from '@/lib/adventureUrl';
import { isExpoGo } from '@/lib/isExpoGo';
import { useAuthStore } from '@/stores/authStore';
import {
  fetchWonderlandSave,
  putWonderlandSave,
  type WonderlandSave,
} from '@/services/wonderlandService';

type NativeWebView = {
  default?: unknown;
  WebView?: typeof import('react-native-webview').WebView;
};

function loadWebView() {
  if (Platform.OS === 'web' || isExpoGo()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-webview') as NativeWebView;
    return mod.WebView ?? (mod.default as NativeWebView['WebView']) ?? null;
  } catch {
    return null;
  }
}

const WebView = loadWebView();

type AdventurePlayerProps = {
  islandId?: 'bellwater';
  sessionToken?: string;
};

type BootstrapPayload = {
  userId?: string;
  displayName?: string;
  islandId: string;
  unlocked: boolean;
  objective?: string;
  coins?: number;
  save: WonderlandSave | null;
  sessionToken?: string;
};

/**
 * WonderRank host chrome + PlayCanvas Wonderland embed (landscape).
 * Each signed-in user gets a private island save synced through the API.
 */
export function AdventurePlayer({ islandId = 'bellwater', sessionToken }: AdventurePlayerProps) {
  const insets = useSafeAreaInsets();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const webRef = useRef<{ injectJavaScript?: (js: string) => void } | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<WonderlandSave | null>(null);

  const uri = useMemo(
    () => adventurePlayUrl({ session: sessionToken ?? token ?? undefined, embedded: true }),
    [sessionToken, token],
  );

  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [gameReady, setGameReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [objective, setObjective] = useState('Gather wood, flowers, and grow your island.');
  const [cloudSave, setCloudSave] = useState<WonderlandSave | null>(null);
  const [wonderrankCoins, setWonderRankCoins] = useState<number | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(bellwaterAdventureStatusUrl());
        const json = (await res.json()) as { ready?: boolean };
        if (!cancelled) setServerReady(Boolean(json.ready));
      } catch {
        if (!cancelled) setServerReady(false);
      }
    })();
    return () => {
      cancelled = true;
      if (hideTimer.current) clearTimeout(hideTimer.current);
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    // Guests keep Wonderland on-device only — never pull/push cloud island saves
    if (!token || user?.isGuest) {
      setCloudSave(null);
      setWonderRankCoins(undefined);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchWonderlandSave(token);
        if (!cancelled) {
          setCloudSave(data.save);
          setWonderRankCoins(
            typeof data.wonderrankCoins === 'number'
              ? data.wonderrankCoins
              : typeof data.save?.coins === 'number'
                ? data.save.coins
                : undefined,
          );
        }
      } catch {
        if (!cancelled) {
          setCloudSave(null);
          setWonderRankCoins(undefined);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user?.isGuest]);

  const bootstrap = useMemo<BootstrapPayload>(
    () => ({
      userId: user?.id,
      displayName: user?.displayName,
      islandId,
      unlocked: true,
      objective: 'Gather wood, flowers, and grow your island.',
      coins: user?.isGuest ? undefined : wonderrankCoins,
      // Guests: never inject cloud save — island stays on this device's WebView storage
      save: user?.isGuest
        ? null
        : cloudSave
          ? { ...cloudSave, coins: wonderrankCoins ?? cloudSave.coins }
          : wonderrankCoins != null
            ? { version: 3, coins: wonderrankCoins }
            : null,
      sessionToken: sessionToken ?? token ?? undefined,
    }),
    [user?.id, user?.displayName, user?.isGuest, islandId, cloudSave, wonderrankCoins, sessionToken, token],
  );

  const pushBootstrap = useCallback(() => {
    const msg = { type: 'adventure.bootstrap', bootstrap };
    const js = `(function(){try{window.__applyWonderRankBootstrap && window.__applyWonderRankBootstrap(${JSON.stringify(
      bootstrap,
    )});window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(msg)}}));}catch(e){}true;})();`;
    webRef.current?.injectJavaScript?.(js);
    try {
      iframeRef.current?.contentWindow?.postMessage(msg, '*');
    } catch {
      /* ignore */
    }
  }, [bootstrap]);

  useEffect(() => {
    if (gameReady) pushBootstrap();
  }, [gameReady, pushBootstrap]);

  const queueCloudSave = useCallback(
    (save: WonderlandSave) => {
      if (!token || user?.isGuest) return;
      pendingSave.current = save;
      if (saveTimer.current) return;
      saveTimer.current = setTimeout(() => {
        saveTimer.current = null;
        const next = pendingSave.current;
        pendingSave.current = null;
        if (!next) return;
        void putWonderlandSave(token, next).catch(() => {
          /* offline — local WebView storage still holds a copy */
        });
      }, 900);
    },
    [token, user?.isGuest],
  );

  function onAdventureMessage(raw: string) {
    try {
      const msg = JSON.parse(raw) as {
        type?: string;
        text?: string;
        message?: string;
        code?: string;
        payload?: { save?: WonderlandSave };
      };
      if (msg.type === 'adventure.ready') {
        setGameReady(true);
        pushBootstrap();
      }
      if (msg.type === 'adventure.needBootstrap') pushBootstrap();
      if (msg.type === 'adventure.objective' && msg.text) setObjective(msg.text);
      if (msg.type === 'adventure.error' && msg.message) setLoadError(msg.message);
      if (msg.type === 'adventure.exit') router.back();
      if (msg.type === 'adventure.event' && msg.code === 'wonderland.save' && msg.payload?.save) {
        queueCloudSave(msg.payload.save);
      }
    } catch {
      if (raw === 'island-ready') setGameReady(true);
    }
  }

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMsg = (event: MessageEvent) => {
      const data = event.data;
      if (!data) return;
      if (typeof data === 'string') onAdventureMessage(data);
      else if (typeof data === 'object') onAdventureMessage(JSON.stringify(data));
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushBootstrap, queueCloudSave]);

  const canEmbed = Boolean(WebView) && !isExpoGo() && serverReady !== false;
  const showLoader = !gameReady;

  return (
    <View style={styles.root}>
      {Platform.OS === 'web' && serverReady !== false ? (
        createElement('iframe', {
          ref: (node: HTMLIFrameElement | null) => {
            iframeRef.current = node;
          },
          src: uri,
          style: { flex: 1, width: '100%', height: '100%', border: 'none' },
          allow: 'autoplay; fullscreen; pointer-lock',
          title: 'Wonderland',
          onLoad: () => {
            pushBootstrap();
            hideTimer.current = setTimeout(() => setGameReady(true), 1500);
          },
        })
      ) : WebView && serverReady !== false ? (
        <WebView
          ref={(r: unknown) => {
            webRef.current = r as { injectJavaScript?: (js: string) => void } | null;
          }}
          source={{ uri }}
          style={styles.web}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          mixedContentMode="always"
          cacheEnabled
          cacheMode="LOAD_DEFAULT"
          allowFileAccess
          setSupportMultipleWindows={false}
          overScrollMode="never"
          bounces={false}
          androidLayerType="none"
          setBuiltInZoomControls={false}
          scalesPageToFit={false}
          webviewDebuggingEnabled={__DEV__}
          onMessage={(e: { nativeEvent: { data: string } }) => onAdventureMessage(e.nativeEvent.data)}
          onLoadEnd={() => {
            pushBootstrap();
            hideTimer.current = setTimeout(() => setGameReady(true), 12000);
          }}
          onHttpError={(e: { nativeEvent: { statusCode: number } }) => {
            if (e.nativeEvent.statusCode >= 400) {
              setLoadError(`Adventure file ${e.nativeEvent.statusCode}`);
            }
          }}
          onError={(e: { nativeEvent: { description?: string } }) =>
            setLoadError(e.nativeEvent.description || 'Could not open Wonderland')
          }
        />
      ) : null}

      {showLoader ? (
        <View style={styles.cover} pointerEvents={serverReady === false || loadError || isExpoGo() ? 'auto' : 'none'}>
          <Text style={styles.kicker}>WONDERRANK · WONDERLAND</Text>
          {serverReady === null && !loadError ? <ActivityIndicator color="#E8F0E6" size="large" /> : null}
          <Text style={styles.title}>
            {loadError
              ? 'Couldn’t enter'
              : serverReady === false
                ? 'Wonderland isn’t on the network'
                : isExpoGo()
                  ? 'Open the WonderRank app'
                  : 'Wonderland'}
          </Text>
          <Text style={styles.hint}>
            {loadError
              ? loadError
              : serverReady === false
                ? 'Start the API and build the adventure: npm run adventure:build'
                : isExpoGo()
                  ? 'Wonderland needs the WonderRank app build (not Expo Go).'
                  : canEmbed
                    ? objective
                    : 'Loading Wonderland…'}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Leave Wonderland"
        onPress={() => {
          if (token && pendingSave.current) {
            void putWonderlandSave(token, pendingSave.current);
          }
          router.back();
        }}
        style={[styles.back, { top: Math.max(insets.top, 10), left: Math.max(insets.left, 12) }]}
      >
        <Ionicons name="chevron-back" size={18} color="#F8FAFC" />
        <Text style={styles.backLabel}>WonderRank</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1A24' },
  web: { flex: 1, backgroundColor: '#0B1A24' },
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B1A24',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  kicker: { color: 'rgba(226,236,245,0.7)', fontSize: 12, fontWeight: '800', letterSpacing: 1.6 },
  title: { color: '#F8FAFC', fontSize: 24, fontWeight: '700', textAlign: 'center' },
  hint: { color: 'rgba(226,236,245,0.78)', fontSize: 14, textAlign: 'center', lineHeight: 21, maxWidth: 360 },
  back: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(11,26,36,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    zIndex: 20,
  },
  backLabel: { color: '#F8FAFC', fontWeight: '600', fontSize: 13 },
});
