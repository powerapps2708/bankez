/**
 * React Three Fiber entry — must match Canvas platform (web vs native).
 * Using `@react-three/fiber` inside `@react-three/fiber/native` Canvas causes many runtime errors on Expo Go.
 */
import { Platform } from 'react-native';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const mod = Platform.OS === 'web' ? require('@react-three/fiber') : require('@react-three/fiber/native');

export const Canvas = mod.Canvas as typeof import('@react-three/fiber').Canvas;
export const useFrame = mod.useFrame as typeof import('@react-three/fiber').useFrame;
export const useThree = mod.useThree as typeof import('@react-three/fiber').useThree;
export const useLoader = mod.useLoader as typeof import('@react-three/fiber').useLoader;
