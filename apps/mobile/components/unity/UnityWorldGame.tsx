import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BankezUnityView,
  postMessageToUnity,
  useUnityMessages,
  type UnityToRnMessage,
} from 'expo-bankez-unity';
import { toUnityWorldSnapshot } from '@bankez/game-bridge';
import Constants from 'expo-constants';
import { GameHUD } from '@/components/world3d/game/GameHUD.web';
import type { MyWorldGameProps } from '@/components/world3d/MyWorldGame.types';
import { colors } from '@/constants/colors';
import { useAuthStore } from '@/stores/authStore';

type Props = MyWorldGameProps;

function apiBaseUrl(): string {
  return (
    (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
    process.env.EXPO_PUBLIC_API_URL ??
    'http://localhost:3000/v1'
  );
}

export function UnityWorldGame({
  world,
  buildMode,
  selectedBuilding,
  movingPlacementId,
  onPlaceAt,
  onPlacementPress,
  onOpenBuild,
  onOpenPractice,
  onOpenShowcase,
  onExit,
}: Props) {
  const token = useAuthStore((s) => s.token) ?? '';
  const readyRef = useRef(false);
  const touchRef = useRef({ forward: 0, strafe: 0, lookDx: 0, lookDy: 0, runHeld: false });
  const [placementRotation, setPlacementRotation] = useState(0);

  const snapshot = useMemo(
    () =>
      toUnityWorldSnapshot(world, {
        apiBaseUrl: apiBaseUrl(),
        authToken: token,
        buildMode,
        selectedBuilding,
      }),
    [world, token, buildMode, selectedBuilding],
  );

  const sendLoad = useCallback(() => {
    postMessageToUnity({ type: 'LOAD_WORLD', payload: snapshot });
    readyRef.current = true;
  }, [snapshot]);

  useEffect(() => {
    setPlacementRotation(0);
  }, [selectedBuilding?.id, movingPlacementId]);

  useEffect(() => {
    if (readyRef.current) {
      postMessageToUnity({ type: 'PATCH_WORLD', payload: snapshot });
    }
  }, [snapshot]);

  useEffect(() => {
    postMessageToUnity({
      type: 'SET_BUILD_MODE',
      buildModeEnabled: buildMode,
      selectedBuilding: snapshot.selectedBuilding,
    });
  }, [buildMode, snapshot.selectedBuilding]);

  useEffect(() => {
    const id = setInterval(() => {
      if (!readyRef.current) return;
      const t = touchRef.current;
      postMessageToUnity({
        type: 'SET_TOUCH_INPUT',
        moveForward: t.forward,
        moveStrafe: t.strafe,
        lookDx: t.lookDx,
        lookDy: t.lookDy,
        runHeld: t.runHeld,
      });
      t.lookDx = 0;
      t.lookDy = 0;
    }, 32);
    return () => clearInterval(id);
  }, []);

  const handleUnityMessage = useCallback(
    (raw: UnityToRnMessage) => {
      switch (raw.type) {
        case 'READY':
          sendLoad();
          break;
        case 'EXIT':
          onExit();
          break;
        case 'REQUEST_PLACE':
          onPlaceAt(raw.payload.gridX, raw.payload.gridY, placementRotation);
          break;
        case 'ENTER_BUILDING': {
          const layoutId = raw.payload?.layoutId;
          if (layoutId && onPlacementPress && world.landPlacements) {
            const placement = world.landPlacements.find((p) => p.id === layoutId);
            if (placement) onPlacementPress(placement);
          }
          break;
        }
        case 'OPEN_PRACTICE':
          onOpenPractice?.();
          break;
        case 'ERROR': {
          const errMsg =
            'payload' in raw && raw.payload && typeof raw.payload === 'object' && 'message' in raw.payload
              ? String((raw.payload as { message: string }).message)
              : 'message' in raw
                ? String((raw as { message: string }).message)
                : 'Unity error';
          if (__DEV__) console.warn('[UnityWorldGame]', errMsg);
          break;
        }
      }
    },
    [onExit, onOpenPractice, onPlaceAt, onPlacementPress, placementRotation, sendLoad, world.landPlacements],
  );

  useUnityMessages(handleUnityMessage);

  useEffect(() => {
    const id = setTimeout(() => {
      if (!readyRef.current) sendLoad();
    }, 900);
    return () => clearTimeout(id);
  }, [sendLoad]);

  const handleRotatePlace = useCallback(() => {
    setPlacementRotation((r) => (r + 1) % 4);
  }, []);

  const handleTouchMove = useCallback((forward: number, strafe: number) => {
    touchRef.current.forward = forward;
    touchRef.current.strafe = strafe;
  }, []);

  const handleTouchCamera = useCallback((dx: number, dy: number) => {
    touchRef.current.lookDx += dx;
    touchRef.current.lookDy += dy;
  }, []);

  const handleSprint = useCallback((active: boolean) => {
    touchRef.current.runHeld = active;
  }, []);

  const sendAction = useCallback((action: 'jump' | 'interact' | 'emote' | 'sit') => {
    if (!readyRef.current) return;
    postMessageToUnity({ type: 'SET_ACTION_INPUT', action });
  }, []);

  const handleJump = useCallback(() => sendAction('jump'), [sendAction]);
  const handleInteract = useCallback(() => sendAction('interact'), [sendAction]);
  const handleToggleSit = useCallback(() => sendAction('sit'), [sendAction]);
  const handleEnterBuilding = useCallback(() => sendAction('interact'), [sendAction]);

  if (!BankezUnityView) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Unity view missing</Text>
        <Text style={styles.hint}>Rebuild the Android Dev Client so the Unity library is linked.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root} collapsable={false}>
      <BankezUnityView style={styles.unity} pointerEvents="auto" />
      <GameHUD
        coins={world.coins ?? 0}
        landLabel={world.land.label}
        buildMode={buildMode && Boolean(selectedBuilding)}
        nearEnter={null}
        nearQuiz={false}
        onExit={onExit}
        onToggleBuild={onOpenBuild}
        onOpenShowcase={onOpenShowcase}
        onInteract={handleInteract}
        onEnterBuilding={handleEnterBuilding}
        onJump={handleJump}
        onSprint={handleSprint}
        onToggleSit={handleToggleSit}
        sitting={false}
        sprinting={touchRef.current.runHeld}
        touchMove={handleTouchMove}
        touchCamera={handleTouchCamera}
        onRotatePlace={handleRotatePlace}
        placementRotation={placementRotation}
        movingPlacementId={movingPlacementId}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  unity: { ...StyleSheet.absoluteFillObject, backgroundColor: 'transparent' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0a1628',
  },
  title: { color: '#fff', fontWeight: '800', fontSize: 16, marginBottom: 8 },
  hint: { color: 'rgba(255,255,255,0.65)', textAlign: 'center', lineHeight: 20 },
});
