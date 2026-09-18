import Constants from 'expo-constants';

/** Expo Go cannot embed a WebView. The Bankez Android build can. */
export function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}
