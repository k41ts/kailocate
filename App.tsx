// ===========================
// KaiLocate — Entry Point
// ===========================
//
// IMPORTANT: Background location task must be imported at top-level
// before any React component renders.
//

// Register background location task (must be at module scope)
import './src/services/locationTask';

import React from 'react';
import { AuthProvider } from './src/hooks/useAuth';
import { ThemeProvider } from './src/context/ThemeContext';
import AppNavigator from './src/navigation/AppNavigator';

import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
