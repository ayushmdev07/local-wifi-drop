import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import ScannerScreen from './src/screens/ScannerScreen';
import DropFeedScreen from './src/screens/DropFeedScreen';
import {
  clearPairingCredentials,
  loadPairingCredentials,
} from './src/services/apiClient';

export default function App() {
  const [credentials, setCredentials] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      const saved = await loadPairingCredentials();
      setCredentials(saved);
      setIsLoading(false);
    }
    restoreSession();
  }, []);

  const handleUnpair = async () => {
    await clearPairingCredentials();
    setCredentials(null);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />
      {credentials ? (
        <DropFeedScreen credentials={credentials} onUnpair={handleUnpair} />
      ) : (
        <ScannerScreen onPaired={setCredentials} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});