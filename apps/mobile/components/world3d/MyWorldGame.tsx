import { Platform } from 'react-native';

export type { MyWorldGameProps, MyWorldGameProps as Props } from './MyWorldGame.types';

const impl =
  Platform.OS === 'web'
    ? require('./MyWorldGame.web')
    : require('./MyWorldGame.native');

export const MyWorldGame = impl.MyWorldGame as typeof import('./MyWorldGame.native').MyWorldGame;
