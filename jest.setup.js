/* eslint-env jest */
/* Mocks for native modules that don't exist in the Jest environment. */
jest.mock('react-native-keychain', () => ({
  setGenericPassword: jest.fn(() => Promise.resolve(true)),
  getGenericPassword: jest.fn(() => Promise.resolve(false)),
  resetGenericPassword: jest.fn(() => Promise.resolve(true)),
}));

/* Icons render as nothing in tests (lucide ships ESM .mjs files Jest doesn't transform). */
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));

/* Firebase native modules don't exist in Jest – auth functions are plain mocks. */
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(() => ({ currentUser: null })),
  getIdToken: jest.fn(() => Promise.resolve('test-id-token')),
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
  verifyPhoneNumber: jest.fn(),
  signInWithCredential: jest.fn(),
  linkWithCredential: jest.fn(),
  signOut: jest.fn(),
  PhoneAuthProvider: { credential: jest.fn() },
}));

/* Animation / graphics native modules (Reanimated, Skia, Lottie, Rive). */
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
// Reanimated 4.8's bundled mock crashes in Jest (setCSSEventHandler), so use a light manual one.
jest.mock('react-native-reanimated', () => {
  const RN = require('react-native');
  const chain = new Proxy(function () {}, { get: () => () => chain, apply: () => chain });
  const identity = v => v;
  const animated = {
    View: RN.View,
    Text: RN.Text,
    Image: RN.Image,
    ScrollView: RN.ScrollView,
    createAnimatedComponent: c => c,
  };
  return {
    __esModule: true,
    default: animated,
    ...animated,
    useSharedValue: v => ({ value: v }),
    useDerivedValue: fn => ({ value: fn() }),
    useAnimatedStyle: fn => fn(),
    useAnimatedProps: fn => fn(),
    withTiming: identity,
    withSpring: identity,
    withDelay: (_, v) => v,
    withRepeat: identity,
    withSequence: (...v) => v[v.length - 1],
    interpolate: (_v, _input, output) => output[0],
    runOnJS: fn => fn,
    Easing: new Proxy({}, { get: () => () => identity }),
    FadeIn: chain,
    FadeOut: chain,
    FadeInDown: chain,
    FadeInUp: chain,
    ZoomIn: chain,
  };
});
jest.mock('@shopify/react-native-skia', () => {
  const React = require('react');
  const component = () => () => null;
  return new Proxy(
    {
      rect: (x, y, width, height) => ({ x, y, width, height }),
      rrect: (r, rx, ry) => ({ rect: r, rx, ry }),
      vec: (x, y) => ({ x, y }),
      Canvas: ({ children }) => React.createElement(React.Fragment, null, children),
    },
    { get: (target, key) => (key in target ? target[key] : component()) },
  );
});
jest.mock('lottie-react-native', () => () => null);
jest.mock('rive-react-native', () => ({
  __esModule: true,
  default: () => null,
  Fit: { Contain: 'contain', Cover: 'cover' },
}));

/* Push notifications: FCM messaging and Notifee have no native side in Jest. */
jest.mock('@react-native-firebase/messaging', () => ({
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2, EPHEMERAL: 3 },
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(() => Promise.resolve('test-fcm-token')),
  requestPermission: jest.fn(() => Promise.resolve(1)),
  onMessage: jest.fn(() => () => {}),
  onTokenRefresh: jest.fn(() => () => {}),
  setBackgroundMessageHandler: jest.fn(),
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn(() => Promise.resolve('default')),
    displayNotification: jest.fn(() => Promise.resolve()),
    onForegroundEvent: jest.fn(() => () => {}),
    onBackgroundEvent: jest.fn(),
  },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  EventType: { PRESS: 1, DISMISSED: 0 },
}));

/* Push notifications: Firebase Messaging + Notifee native modules. */
jest.mock('@react-native-firebase/messaging', () => ({
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2, EPHEMERAL: 3 },
  getMessaging: jest.fn(() => ({})),
  getToken: jest.fn(() => Promise.resolve('test-fcm-token')),
  onMessage: jest.fn(() => () => {}),
  onTokenRefresh: jest.fn(() => () => {}),
  requestPermission: jest.fn(() => Promise.resolve(1)),
  setBackgroundMessageHandler: jest.fn(),
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn(() => Promise.resolve('default')),
    displayNotification: jest.fn(() => Promise.resolve()),
    onForegroundEvent: jest.fn(() => () => {}),
    onBackgroundEvent: jest.fn(),
  },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  EventType: { PRESS: 1 },
}));

/* Document picker ships untranspiled ESM and needs a native module. */
jest.mock('@react-native-documents/picker', () => ({
  pick: jest.fn(() => Promise.resolve([])),
  types: { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', allFiles: '*/*' },
  isErrorWithCode: jest.fn(() => false),
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
}));

/* PDF viewer + file-system native modules. Tests that need specific behaviour mock these themselves. */
jest.mock('react-native-pdf', () => () => null);
jest.mock('react-native-blob-util', () => ({
  __esModule: true,
  default: {
    fs: {
      dirs: { CacheDir: '/cache', DocumentDir: '/documents', DownloadDir: '/downloads' },
      writeFile: jest.fn(() => Promise.resolve()),
      exists: jest.fn(() => Promise.resolve(false)),
      unlink: jest.fn(() => Promise.resolve()),
    },
    android: { addCompleteDownload: jest.fn(() => Promise.resolve()) },
    MediaCollection: { copyToMediaStore: jest.fn(() => Promise.resolve('')) },
    config: jest.fn(() => ({ fetch: jest.fn(() => Promise.resolve({ path: () => '' })) })),
  },
}));
