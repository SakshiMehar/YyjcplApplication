import React from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { Provider } from 'react-redux';
import { CelebrateProvider } from '../components/animated';
import { store } from '../store';
import { colors } from '../theme';
import { ThemeModeProvider, useThemeMode } from '../theme/ThemeMode';
import PushNotificationManager from '../services/firebase/PushNotificationManager';
import RootNavigator from './RootNavigator';
import AccountSessionMonitor from '../modules/auth/components/AccountSessionMonitor';
import { flushPendingNotificationNavigation, navigationRef } from '../navigation/notificationNavigation';

export default function AppProvider() {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <Provider store={store}>
        <ThemeModeProvider>
          <PushNotificationManager />
          <AccountSessionMonitor />
          <SafeAreaProvider><AppShell /></SafeAreaProvider>
        </ThemeModeProvider>
      </Provider>
    </GestureHandlerRootView>
  );
}

function AppShell() {
  const { isDark, palette } = useThemeMode();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
    },
  };

  return (
    <>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <CelebrateProvider>
        <NavigationContainer ref={navigationRef} theme={navTheme} onReady={flushPendingNotificationNavigation}>
          <RootNavigator />
        </NavigationContainer>
      </CelebrateProvider>
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
