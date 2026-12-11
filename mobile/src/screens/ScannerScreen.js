// import React, { useState } from 'react';
// import {
//   ActivityIndicator,
//   Alert,
//   Modal,
//   StyleSheet,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from 'react-native';
// import { CameraView, useCameraPermissions } from 'expo-camera';
// import { Ionicons } from '@expo/vector-icons';
// import {
//   savePairingCredentials,
//   verifyServerHealth,
// } from '../services/apiClient';

// export default function ScannerScreen({ onPaired }) {
//   const [permission, requestPermission] = useCameraPermissions();
//   const [hasScanned, setHasScanned] = useState(false);
//   const [isConnecting, setIsConnecting] = useState(false);
//   const [isManualModalVisible, setIsManualModalVisible] = useState(false);
//   const [manualUrl, setManualUrl] = useState('');
//   const [manualToken, setManualToken] = useState('');

//   const normalizeServerUrl = (input) => {
//     let url = input.trim().replace(/\/+$/, '');
//     if (!/^https?:\/\//i.test(url)) {
//       url = `http://${url}`;
//     }
//     // Append default port 5050 if no port was typed
//     const withoutProtocol = url.replace(/^https?:\/\//i, '');
//     if (!withoutProtocol.includes(':')) {
//       url = `${url}:5050`;
//     }
//     return url;
//   };

//   const completePairing = async (rawUrl, rawToken) => {
//     const cleanedToken = rawToken?.trim().toUpperCase();

//     if (!rawUrl?.trim() || !cleanedToken) {
//       Alert.alert('Invalid Details', 'Both server IP/URL and session token are required.');
//       return;
//     }

//     const cleanedUrl = normalizeServerUrl(rawUrl);
//     setIsConnecting(true);

//     try {
//       await verifyServerHealth(cleanedUrl);
//       const savedCredentials = await savePairingCredentials({
//         url: cleanedUrl,
//         token: cleanedToken,
//       });
//       setIsManualModalVisible(false);
//       onPaired(savedCredentials);
//     } catch (error) {
//       Alert.alert(
//         'Connection Failed',
//         `Tried: ${cleanedUrl}\nError: ${error.message}\n\nVerify the IP matches your PC terminal.`
//       );
//       setHasScanned(false);
//     } finally {
//       setIsConnecting(false);
//     }
//   };
  
//   const handleBarcodeScanned = ({ data }) => {
//     if (hasScanned || isConnecting) return;
//     setHasScanned(true);

//     try {
//       const parsedPayload = JSON.parse(data);
//       if (!parsedPayload?.url || !parsedPayload?.token) {
//         throw new Error('Missing pairing fields');
//       }
//       completePairing(parsedPayload.url, parsedPayload.token);
//     } catch {
//       Alert.alert(
//         'Invalid QR Code',
//         'Please scan the QR code printed in your PC server terminal.',
//         [{ text: 'Try Again', onPress: () => setHasScanned(false) }]
//       );
//     }
//   };

//   if (!permission) {
//     return (
//       <View style={styles.centeredContainer}>
//         <ActivityIndicator size="large" color="#38BDF8" />
//       </View>
//     );
//   }

//   if (!permission.granted) {
//     return (
//       <View style={styles.centeredContainer}>
//         <Ionicons name="camera-outline" size={56} color="#38BDF8" />
//         <Text style={styles.title}>Camera Access Needed</Text>
//         <Text style={styles.subtitle}>
//           Grant camera permission to scan the pairing QR code from your PC terminal.
//         </Text>
//         <TouchableOpacity style={styles.primaryButton} onPress={requestPermission}>
//           <Text style={styles.primaryButtonText}>Allow Camera</Text>
//         </TouchableOpacity>
//         <TouchableOpacity
//           style={styles.secondaryButton}
//           onPress={() => setIsManualModalVisible(true)}
//         >
//           <Text style={styles.secondaryButtonText}>Enter IP Manually</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <View style={styles.headerBox}>
//         <Text style={styles.overlayTitle}>Pair with PC</Text>
//         <Text style={styles.overlaySubtitle}>
//           Point your camera at the QR code in PowerShell
//         </Text>
//       </View>

//       <View style={styles.scanFrame}>
//         <CameraView
//           key={permission.granted ? 'camera-active' : 'camera-inactive'}
//           style={StyleSheet.absoluteFill}
//           facing="back"
//           barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
//           onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
//         />
//         {isConnecting && (
//           <View style={styles.connectingOverlay}>
//             <ActivityIndicator size="large" color="#38BDF8" />
//           </View>
//         )}
//       </View>

//       <TouchableOpacity
//         style={styles.manualTrigger}
//         onPress={() => setIsManualModalVisible(true)}
//       >
//         <Ionicons name="keypad-outline" size={18} color="#F8FAFC" />
//         <Text style={styles.manualTriggerText}>Enter IP & Token Manually</Text>
//       </TouchableOpacity>

//       <Modal
//         visible={isManualModalVisible}
//         animationType="slide"
//         transparent
//         onRequestClose={() => setIsManualModalVisible(false)}
//       >
//         <View style={styles.modalBackdrop}>
//           <View style={styles.modalCard}>
//             <Text style={styles.modalTitle}>Manual Connection</Text>

//             <Text style={styles.inputLabel}>Server URL</Text>
//             <TextInput
//               style={styles.input}
//               value={manualUrl}
//               onChangeText={setManualUrl}
//               placeholder="http://192.168.1.15:5050"
//               placeholderTextColor="#64748B"
//               autoCapitalize="none"
//               autoCorrect={false}
//             />

//             <Text style={styles.inputLabel}>Session Token</Text>
//             <TextInput
//               style={styles.input}
//               value={manualToken}
//               onChangeText={setManualToken}
//               placeholder="e.g. A9F2K1"
//               placeholderTextColor="#64748B"
//               autoCapitalize="characters"
//               autoCorrect={false}
//               maxLength={8}
//             />

//             <View style={styles.modalActions}>
//               <TouchableOpacity
//                 style={styles.cancelButton}
//                 onPress={() => setIsManualModalVisible(false)}
//               >
//                 <Text style={styles.cancelButtonText}>Cancel</Text>
//               </TouchableOpacity>

//               <TouchableOpacity
//                 style={styles.connectButton}
//                 disabled={isConnecting}
//                 onPress={() => completePairing(manualUrl, manualToken)}
//               >
//                 {isConnecting ? (
//                   <ActivityIndicator size="small" color="#0F172A" />
//                 ) : (
//                   <Text style={styles.connectButtonText}>Connect</Text>
//                 )}
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       </Modal>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#0F172A',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingVertical: 64,
//     paddingHorizontal: 24,
//   },
//   scanFrame: {
//     width: 260,
//     height: 260,
//     borderRadius: 20,
//     borderWidth: 3,
//     borderColor: '#38BDF8',
//     overflow: 'hidden',
//     backgroundColor: '#000000',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   connectingOverlay: {
//     ...StyleSheet.absoluteFillObject,
//     backgroundColor: 'rgba(15, 23, 42, 0.65)',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   centeredContainer: {
//     flex: 1,
//     backgroundColor: '#0F172A',
//     alignItems: 'center',
//     justifyContent: 'center',
//     padding: 24,
//   },
//   title: {
//     color: '#F8FAFC',
//     fontSize: 22,
//     fontWeight: '700',
//     marginTop: 16,
//   },
//   subtitle: {
//     color: '#94A3B8',
//     fontSize: 14,
//     textAlign: 'center',
//     marginTop: 8,
//     marginBottom: 24,
//   },
//   primaryButton: {
//     backgroundColor: '#38BDF8',
//     paddingVertical: 14,
//     paddingHorizontal: 28,
//     borderRadius: 12,
//     width: '100%',
//     alignItems: 'center',
//   },
//   primaryButtonText: {
//     color: '#0F172A',
//     fontSize: 16,
//     fontWeight: '700',
//   },
//   secondaryButton: {
//     marginTop: 14,
//     paddingVertical: 12,
//   },
//   secondaryButtonText: {
//     color: '#38BDF8',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   camera: {
//     flex: 1,
//     width: '100%',
//   },
//   overlay: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     zIndex: 10,
//     backgroundColor: 'rgba(15, 23, 42, 0.35)',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingVertical: 64,
//     paddingHorizontal: 24,
//   },
//   headerBox: {
//     alignItems: 'center',
//   },
//   overlayTitle: {
//     color: '#F8FAFC',
//     fontSize: 24,
//     fontWeight: '700',
//   },
//   overlaySubtitle: {
//     color: '#CBD5E1',
//     fontSize: 14,
//     marginTop: 6,
//   },
//   scanFrame: {
//     width: 240,
//     height: 240,
//     borderRadius: 20,
//     borderWidth: 3,
//     borderColor: '#38BDF8',
//     backgroundColor: 'rgba(56, 189, 248, 0.06)',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   manualTrigger: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     backgroundColor: 'rgba(30, 41, 59, 0.9)',
//     paddingVertical: 12,
//     paddingHorizontal: 20,
//     borderRadius: 999,
//     borderWidth: 1,
//     borderColor: '#334155',
//   },
//   manualTriggerText: {
//     color: '#F8FAFC',
//     fontSize: 14,
//     fontWeight: '600',
//   },
//   modalBackdrop: {
//     flex: 1,
//     backgroundColor: 'rgba(0, 0, 0, 0.7)',
//     justifyContent: 'center',
//     padding: 20,
//   },
//   modalCard: {
//     backgroundColor: '#1E293B',
//     borderRadius: 16,
//     padding: 20,
//     borderWidth: 1,
//     borderColor: '#334155',
//   },
//   modalTitle: {
//     color: '#F8FAFC',
//     fontSize: 18,
//     fontWeight: '700',
//     marginBottom: 16,
//   },
//   inputLabel: {
//     color: '#94A3B8',
//     fontSize: 12,
//     fontWeight: '600',
//     marginBottom: 6,
//     marginTop: 10,
//   },
//   input: {
//     backgroundColor: '#0F172A',
//     color: '#F8FAFC',
//     borderRadius: 10,
//     paddingHorizontal: 14,
//     paddingVertical: 12,
//     borderWidth: 1,
//     borderColor: '#334155',
//     fontSize: 15,
//   },
//   modalActions: {
//     flexDirection: 'row',
//     justifyContent: 'flex-end',
//     gap: 12,
//     marginTop: 22,
//   },
//   cancelButton: {
//     paddingVertical: 12,
//     paddingHorizontal: 16,
//   },
//   cancelButtonText: {
//     color: '#94A3B8',
//     fontWeight: '600',
//   },
//   connectButton: {
//     backgroundColor: '#38BDF8',
//     paddingVertical: 12,
//     paddingHorizontal: 22,
//     borderRadius: 10,
//     minWidth: 100,
//     alignItems: 'center',
//   },
//   connectButtonText: {
//     color: '#0F172A',
//     fontWeight: '700',
//   },
// });



import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import {
  savePairingCredentials,
  verifyServerHealth,
} from '../services/apiClient';

export default function ScannerScreen({ onPaired }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [hasScanned, setHasScanned] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isManualModalVisible, setIsManualModalVisible] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const [manualToken, setManualToken] = useState('');

  const normalizeServerUrl = (input) => {
    let url = input.trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(url)) {
      url = `http://${url}`;
    }
    // Append default port 5050 if no port was typed
    const withoutProtocol = url.replace(/^https?:\/\//i, '');
    if (!withoutProtocol.includes(':')) {
      url = `${url}:5050`;
    }
    return url;
  };

  const completePairing = async (rawUrl, rawToken) => {
    const cleanedToken = rawToken?.trim().toUpperCase();

    if (!rawUrl?.trim() || !cleanedToken) {
      Alert.alert('Invalid Details', 'Both server IP/URL and session token are required.');
      return;
    }

    const cleanedUrl = normalizeServerUrl(rawUrl);
    setIsConnecting(true);

    try {
      await verifyServerHealth(cleanedUrl);
      const savedCredentials = await savePairingCredentials({
        url: cleanedUrl,
        token: cleanedToken,
      });
      setIsManualModalVisible(false);
      onPaired(savedCredentials);
    } catch (error) {
      Alert.alert(
        'Connection Failed',
        `Tried: ${cleanedUrl}\nError: ${error.message}\n\nVerify the IP matches your PC terminal.`
      );
      setHasScanned(false);
    } finally {
      setIsConnecting(false);
    }
  };
  
  const handleBarcodeScanned = ({ data }) => {
    if (hasScanned || isConnecting) return;
    setHasScanned(true);

    try {
      const parsedPayload = JSON.parse(data);
      if (!parsedPayload?.url || !parsedPayload?.token) {
        throw new Error('Missing pairing fields');
      }
      completePairing(parsedPayload.url, parsedPayload.token);
    } catch {
      Alert.alert(
        'Invalid QR Code',
        'Please scan the QR code printed in your PC server terminal.',
        [{ text: 'Try Again', onPress: () => setHasScanned(false) }]
      );
    }
  };

  if (!permission) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centeredContainer}>
        <Ionicons name="camera-outline" size={56} color="#38BDF8" />
        <Text style={styles.title}>Camera Access Needed</Text>
        <Text style={styles.subtitle}>
          Grant camera permission to scan the pairing QR code from your PC terminal.
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>Allow Camera</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => setIsManualModalVisible(true)}
        >
          <Text style={styles.secondaryButtonText}>Enter IP Manually</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
      />

      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.headerBox}>
          <Text style={styles.overlayTitle}>Pair with PC</Text>
          <Text style={styles.overlaySubtitle}>
            Point your camera at the QR code in PowerShell
          </Text>
        </View>

        <View style={styles.scanFrame}>
          {isConnecting && (
            <View style={styles.connectingOverlay}>
              <ActivityIndicator size="large" color="#38BDF8" />
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.manualTrigger}
          onPress={() => setIsManualModalVisible(true)}
        >
          <Ionicons name="keypad-outline" size={18} color="#F8FAFC" />
          <Text style={styles.manualTriggerText}>Enter IP & Token Manually</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={isManualModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsManualModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Manual Connection</Text>

            <Text style={styles.inputLabel}>Server URL</Text>
            <TextInput
              style={styles.input}
              value={manualUrl}
              onChangeText={setManualUrl}
              placeholder="http://192.168.1.15:5050"
              placeholderTextColor="#64748B"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.inputLabel}>Session Token</Text>
            <TextInput
              style={styles.input}
              value={manualToken}
              onChangeText={setManualToken}
              placeholder="e.g. A9F2K1"
              placeholderTextColor="#64748B"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setIsManualModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.connectButton}
                disabled={isConnecting}
                onPress={() => completePairing(manualUrl, manualToken)}
              >
                {isConnecting ? (
                  <ActivityIndicator size="small" color="#0F172A" />
                ) : (
                  <Text style={styles.connectButtonText}>Connect</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  scanFrame: {
    width: 270,
    height: 270,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#38BDF8',
    backgroundColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 16,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#38BDF8',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 14,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '600',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  headerBox: {
    alignItems: 'center',
  },
  overlayTitle: {
    color: '#F8FAFC',
    fontSize: 24,
    fontWeight: '700',
  },
  overlaySubtitle: {
    color: '#CBD5E1',
    fontSize: 14,
    marginTop: 6,
  },
  scanFrame: {
    width: 240,
    height: 240,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#38BDF8',
    backgroundColor: 'rgba(56, 189, 248, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(30, 41, 59, 0.9)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#334155',
  },
  manualTriggerText: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  inputLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#0F172A',
    color: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#334155',
    fontSize: 15,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 22,
  },
  cancelButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  cancelButtonText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  connectButton: {
    backgroundColor: '#38BDF8',
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
    minWidth: 100,
    alignItems: 'center',
  },
  connectButtonText: {
    color: '#0F172A',
    fontWeight: '700',
  },
});