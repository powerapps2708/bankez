import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Props = { children: ReactNode; fallback: ReactNode };
type State = { crashed: boolean };

export class World3DErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('My World 3D failed:', error, info.componentStack);
  }

  render() {
    if (this.state.crashed) return this.props.fallback;
    return this.props.children;
  }
}

export function World3DFallbackBanner({ message }: { message?: string }) {
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>{message ?? '3D mode unavailable — using walk mode'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 80,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.75)',
    padding: 10,
    borderRadius: 8,
    zIndex: 100,
  },
  text: { color: '#fff', textAlign: 'center', fontWeight: '600', fontSize: 12 },
});
