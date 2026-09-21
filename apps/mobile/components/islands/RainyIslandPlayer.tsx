import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isExpoGo } from '@/lib/isExpoGo';
import { rainyIslandStatusUrl, rainyIslandUrl } from '@/lib/islandUrl';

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
const ISLAND_CACHE = 'vol3d1';

type IslandPlayerProps = {
  islandId?: 'rainy_village' | 'burning_canyon';
};

export function RainyIslandPlayer({ islandId = 'rainy_village' }: IslandPlayerProps) {
  const insets = useSafeAreaInsets();
  const canyon = islandId === 'burning_canyon';
  const uri = useMemo(() => {
    const base = rainyIslandUrl();
    const join = base.includes('?') ? '&' : '?';
    return `${base}${join}embedded=1&island=${islandId}&v=${ISLAND_CACHE}`;
  }, [islandId]);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [gameReady, setGameReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(rainyIslandStatusUrl());
        const json = (await res.json()) as { ready?: boolean };
        if (!cancelled) setServerReady(Boolean(json.ready));
      } catch {
        if (!cancelled) setServerReady(false);
      }
    })();
    return () => {
      cancelled = true;
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  function onIslandMessage(raw: string) {
    if (raw === 'island-ready') setGameReady(true);
    if (raw.startsWith('island-error:')) setLoadError(raw.slice('island-error:'.length));
  }

  const canEmbed = Boolean(WebView) && !isExpoGo() && serverReady !== false;
  const showLoader = !gameReady;

  return (
    <View style={styles.root}>
      {Platform.OS === 'web' && serverReady !== false ? (
        createElement('iframe', {
          src: uri,
          style: { flex: 1, width: '100%', height: '100%', border: 'none' },
          allow: 'autoplay; fullscreen',
          title: canyon ? 'Burning Canyon' : 'Rainy Island',
          onLoad: () => {
            hideTimer.current = setTimeout(() => setGameReady(true), 1200);
          },
        })
      ) : WebView && serverReady !== false ? (
        <WebView
          source={{ uri }}
          style={styles.web}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          mixedContentMode="always"
          cacheEnabled={false}
          cacheMode="LOAD_NO_CACHE"
          incognito
          allowFileAccess
          allowingReadAccessToURL={uri}
          setSupportMultipleWindows={false}
          overScrollMode="never"
          bounces={false}
          androidLayerType="hardware"
          webviewDebuggingEnabled={__DEV__}
          onMessage={(e) => onIslandMessage(e.nativeEvent.data)}
          onLoadEnd={() => {
            hideTimer.current = setTimeout(() => setGameReady(true), 10000);
          }}
          onHttpError={(e) => {
            if (e.nativeEvent.statusCode >= 400) {
              setLoadError(`Island file ${e.nativeEvent.statusCode}`);
            }
          }}
          onError={(e) => setLoadError(e.nativeEvent.description || 'Could not open the island')}
          injectedJavaScript={`
            (function(){
              var s=document.getElementById('status');
              if(s) s.remove();
              document.documentElement.style.height='100%';
              document.body.style.height='100%';
              var c=document.getElementById('canvas');
              if(c){c.style.width='100%';c.style.height='100%';}
              window.dispatchEvent(new Event('resize'));
              true;
            })();
          `}
        />
      ) : null}

      {showLoader ? (
        <View style={styles.cover} pointerEvents={serverReady === false || loadError || isExpoGo() ? 'auto' : 'none'}>
          <Text style={styles.kicker}>{canyon ? 'BURNING CANYON' : 'RAINY ISLAND'}</Text>
          {serverReady === null && !loadError ? <ActivityIndicator color="#E2ECF5" size="large" /> : null}
          <Text style={styles.title}>
            {loadError
              ? 'Couldn’t enter'
              : serverReady === false
                ? 'Island isn’t on the network'
                : isExpoGo()
                  ? 'Open the WonderRank app'
                  : canyon
                    ? 'Entering the canyon…'
                    : 'Lighting the village…'}
          </Text>
          <Text style={styles.hint}>
            {loadError
              ? loadError
              : serverReady === false
                ? 'Laptop aur phone same Wi‑Fi par hon. API chal rahi honi chahiye.'
                : isExpoGo()
                  ? 'Expo Go cannot play the island. Open the WonderRank app, not Expo Go.'
                  : canEmbed
                    ? canyon
                      ? 'Douse five embers. Then OPEN the chest — fire, star, house.'
                      : 'Walk the road. Something is missing tonight.'
                    : canyon
                      ? 'Entering the canyon…'
                      : 'Entering the village…'}
          </Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={canyon ? 'Leave Burning Canyon' : 'Leave Rainy Island'}
        onPress={() => router.back()}
        style={[styles.back, { top: Math.max(insets.top, 10), left: Math.max(insets.left, 12) }]}
      >
        <Ionicons name="chevron-back" size={18} color="#F8FAFC" />
        <Text style={styles.backLabel}>Leave</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1220' },
  web: { flex: 1, backgroundColor: '#0B1220' },
  cover: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0B1220',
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
    backgroundColor: 'rgba(11,18,32,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    zIndex: 20,
  },
  backLabel: { color: '#F8FAFC', fontWeight: '600', fontSize: 13 },
});
