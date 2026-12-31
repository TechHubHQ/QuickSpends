import { Stack } from "expo-router";
import { useEffect } from "react";
import { LogBox, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message';
import "../src/lib/patchExpoFont";
import { toastConfig } from "../src/components/QSToastConfig";
import QSRouteBottomNav from "../src/components/QSRouteBottomNav";
import { AlertProvider } from "../src/context/AlertContext";
import { AuthProvider } from "../src/context/AuthContext";
import { NotificationPreferencesProvider } from "../src/context/NotificationPreferencesContext";
import { Logger } from "../src/services/logger";
import { ThemeProvider } from "../src/theme/ThemeContext";

LogBox.ignoreLogs([
  /"shadow\*" style props are deprecated/,
  /props.pointerEvents is deprecated/,
  /setLayoutAnimationEnabledExperimental is currently a no-op in the New Architecture/,
  /Unknown event handler property `onStartShouldSetResponder`/,
  /Unknown event handler property `onResponderTerminationRequest`/,
  /Unknown event handler property `onResponderGrant`/,
  /Unknown event handler property `onResponderMove`/,
  /Unknown event handler property `onResponderRelease`/,
  /Unknown event handler property `onResponderTerminate`/,
  /Unknown event handler property `onPressOut`/,
  /TouchableMixin is deprecated/,
]);

// Web-specific console error filtering for React 19 unknown property warnings
if (Platform.OS === 'web' && __DEV__) {
  const originalError = console.error;
  console.error = (...args) => {
    const message = args[0];
    if (
      typeof message === 'string' &&
      (message.includes('Unknown event handler property `onStartShouldSetResponder`') ||
        message.includes('Unknown event handler property `onResponderTerminationRequest`') ||
        message.includes('Unknown event handler property `onResponderGrant`') ||
        message.includes('Unknown event handler property `onResponderMove`') ||
        message.includes('Unknown event handler property `onResponderRelease`') ||
        message.includes('Unknown event handler property `onResponderTerminate`') ||
        message.includes('Unknown event handler property `onPressOut`'))
    ) {
      return;
    }
    originalError(...args);
  };
}

function AppContent() {
  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen
          name="add-transaction"
          options={{
            presentation: "transparentModal",
            animation: "slide_from_bottom",
            contentStyle: { backgroundColor: "transparent" },
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="setup-account"
          options={{
            presentation: "transparentModal",
            animation: "slide_from_bottom",
            contentStyle: { backgroundColor: "transparent" },
            gestureEnabled: true,
          }}
        />
      </Stack>
      <QSRouteBottomNav />
      <Toast config={toastConfig} position="bottom" bottomOffset={40} />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    Logger.info('App Initialized');
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <ThemeProvider>
          <AlertProvider>
            <NotificationPreferencesProvider>
              <AppContent />
            </NotificationPreferencesProvider>
          </AlertProvider>
        </ThemeProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
