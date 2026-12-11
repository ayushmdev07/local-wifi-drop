import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useDropSocket } from '../hooks/useDropSocket';
import { uploadFileToServer } from '../services/apiClient';
import { SafeAreaView } from "react-native-safe-area-context";

function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const scaledSize = bytes / Math.pow(1024, unitIndex);
  return `${scaledSize.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export default function DropFeedScreen({ credentials, onUnpair }) {
  const { url: serverUrl, token: sessionToken } = credentials;
  const {
    isConnected,
    connectionError,
    dropHistory,
    sendClipboardText,
    pullPcClipboard,
    clearHistory,
  } = useDropSocket(serverUrl, sessionToken);

  const [uploadProgress, setUploadProgress] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const handleSendClipboard = async () => {
    try {
      const phoneClipboardText = await Clipboard.getStringAsync();
      if (!phoneClipboardText?.trim()) {
        Alert.alert('Empty Clipboard', 'Copy some text or a link on your phone first.');
        return;
      }
      setIsBusy(true);
      await sendClipboardText(phoneClipboardText);
    } catch (error) {
      Alert.alert('Send Failed', error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const handlePullPcClipboard = async () => {
    try {
      setIsBusy(true);
      const item = await pullPcClipboard();
      if (item?.content) {
        await Clipboard.setStringAsync(item.content);
        Alert.alert('Copied to Phone', 'PC clipboard is now on your phone clipboard.');
      }
    } catch (error) {
      Alert.alert('Pull Failed', error.message);
    } finally {
      setIsBusy(false);
    }
  };

  const handlePickAndUploadFile = async () => {
    try {
      const pickerResult = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (pickerResult.canceled || !pickerResult.assets?.length) {
        return;
      }

      const selectedFile = pickerResult.assets[0];
      setUploadProgress(0);

      await uploadFileToServer({
        serverUrl,
        sessionToken,
        fileAsset: selectedFile,
        onUploadProgress: (percent) => setUploadProgress(percent),
      });
    } catch (error) {
      Alert.alert('Upload Failed', error.message || 'Could not upload file to PC.');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleCopyText = async (content) => {
    await Clipboard.setStringAsync(content);
    Alert.alert('Copied', 'Text copied to your phone clipboard.');
  };

  const handleDownloadFile = async (item) => {
    const downloadUrl = `${serverUrl}${item.downloadPath}?token=${encodeURIComponent(
      sessionToken
    )}`;
    try {
      await Linking.openURL(downloadUrl);
    } catch {
      Alert.alert('Download Error', 'Could not open the file download link.');
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Feed?',
      'This clears the transfer list on both your phone and PC (saved files stay in Downloads/LocalDrop).',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearHistory();
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const renderDropItem = ({ item }) => {
    const isFile = item.type === 'file';
    const timeLabel = new Date(item.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.badgeRow}>
            <Ionicons
              name={isFile ? 'document-attach-outline' : 'clipboard-outline'}
              size={16}
              color="#38BDF8"
            />
            <Text style={styles.senderTag}>
              {item.sender === 'pc' ? 'From PC' : 'From Phone'}
            </Text>
          </View>
          <Text style={styles.timestamp}>{timeLabel}</Text>
        </View>

        {isFile ? (
          <View style={styles.fileBody}>
            {item.mimeType?.startsWith('image/') && (
              <Image
                source={{
                  uri: `${serverUrl}${item.downloadPath}?token=${encodeURIComponent(
                    sessionToken
                  )}`,
                }}
                style={styles.thumbnailPreview}
                resizeMode="cover"
              />
            )}
            <Text style={styles.fileName} numberOfLines={2}>
              {item.originalName}
            </Text>
            <Text style={styles.fileMeta}>{formatFileSize(item.sizeBytes)}</Text>
            <TouchableOpacity
              style={styles.cardActionButton}
              onPress={() => handleDownloadFile(item)}
            >
              <Ionicons name="download-outline" size={16} color="#0F172A" />
              <Text style={styles.cardActionText}>Download</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text style={styles.textContent} numberOfLines={5}>
              {item.content}
            </Text>
            <TouchableOpacity
              style={styles.cardActionButton}
              onPress={() => handleCopyText(item.content)}
            >
              <Ionicons name="copy-outline" size={16} color="#0F172A" />
              <Text style={styles.cardActionText}>Copy Text</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Connection Header */}
      <View style={styles.topBar}>
        <View style={styles.statusGroup}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isConnected ? '#22C55E' : '#EF4444' },
            ]}
          />
          <View>
            <Text style={styles.headerTitle}>
              {isConnected ? 'Connected to PC' : 'Disconnected'}
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {connectionError || serverUrl.replace('http://', '')}
            </Text>
          </View>
        </View>

        <View style={styles.topBarActions}>
          {dropHistory.length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={handleClearHistory}
            >
              <Ionicons name="trash-outline" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.unpairButton} onPress={onUnpair}>
            <Ionicons name="log-out-outline" size={18} color="#F87171" />
            <Text style={styles.unpairText}>Unpair</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Upload Progress Banner */}
      {uploadProgress !== null && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>Uploading file... {uploadProgress}%</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
          </View>
        </View>
      )}

      {/* Drop Feed */}
      <FlatList
        data={dropHistory}
        keyExtractor={(item) => item.id}
        renderItem={renderDropItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="swap-vertical-outline" size={44} color="#475569" />
            <Text style={styles.emptyTitle}>No drops yet</Text>
            <Text style={styles.emptySubtitle}>
              Send your phone clipboard, pull your PC clipboard, or pick a file below.
            </Text>
          </View>
        }
      />

      {/* Bottom Quick Action Bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionButton}
          disabled={!isConnected || isBusy}
          onPress={handleSendClipboard}
        >
          <Ionicons name="arrow-up-circle-outline" size={20} color="#38BDF8" />
          <Text style={styles.actionLabel}>Send Clip</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          disabled={!isConnected || isBusy}
          onPress={handlePullPcClipboard}
        >
          <Ionicons name="arrow-down-circle-outline" size={20} color="#A78BFA" />
          <Text style={styles.actionLabel}>Pull PC</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.primaryActionButton]}
          disabled={!isConnected || uploadProgress !== null}
          onPress={handlePickAndUploadFile}
        >
          {uploadProgress !== null ? (
            <ActivityIndicator size="small" color="#0F172A" />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={20} color="#0F172A" />
              <Text style={styles.primaryActionLabel}>Send File</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  headerTitle: {
    color: '#F8FAFC',
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearButton: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(148, 163, 184, 0.12)',
  },
  unpairButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
  },
  unpairText: {
    color: '#F87171',
    fontSize: 13,
    fontWeight: '600',
  },
  progressContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  progressText: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#0F172A',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
  },
  listContent: {
    padding: 16,
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySubtitle: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  senderTag: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  timestamp: {
    color: '#64748B',
    fontSize: 12,
  },
  textContent: {
    color: '#F8FAFC',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  fileBody: {
    gap: 4,
  },
  thumbnailPreview: {
    width: '100%',
    height: 180,
    borderRadius: 10,
    marginBottom: 8,
    backgroundColor: '#0F172A',
  },
  fileName: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '600',
  },
  fileMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginBottom: 8,
  },
  cardActionButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#38BDF8',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  cardActionText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },
  actionBar: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: '#1E293B',
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
  },
  actionLabel: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  primaryActionButton: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  primaryActionLabel: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },
});