import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PAIRING_STORAGE_KEY = '@local_drop_pairing_v1';

export async function savePairingCredentials({ url, token }) {
  const normalizedUrl = url.replace(/\/+$/, '');
  const payload = { url: normalizedUrl, token: token.trim().toUpperCase() };
  await AsyncStorage.setItem(PAIRING_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export async function loadPairingCredentials() {
  const rawValue = await AsyncStorage.getItem(PAIRING_STORAGE_KEY);
  if (!rawValue) return null;

  try {
    const parsed = JSON.parse(rawValue);
    if (parsed?.url && parsed?.token) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearPairingCredentials() {
  await AsyncStorage.removeItem(PAIRING_STORAGE_KEY);
}

export async function verifyServerHealth(serverUrl) {
  const normalizedUrl = serverUrl.replace(/\/+$/, '');
  const response = await axios.get(`${normalizedUrl}/api/health`, {
    timeout: 5000,
  });
  return response.data;
}

export function createApiClient(serverUrl, sessionToken) {
  return axios.create({
    baseURL: serverUrl.replace(/\/+$/, ''),
    timeout: 30000,
    headers: {
      'x-session-token': sessionToken,
    },
  });
}

export async function uploadFileToServer({
  serverUrl,
  sessionToken,
  fileAsset,
  onUploadProgress,
}) {
  const client = createApiClient(serverUrl, sessionToken);
  const formData = new FormData();

  formData.append('file', {
    uri: fileAsset.uri,
    name: fileAsset.name || `upload-${Date.now()}`,
    type: fileAsset.mimeType || 'application/octet-stream',
  });
  formData.append('sender', 'phone');

  const response = await client.post('/api/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onUploadProgress) {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        onUploadProgress(percentCompleted);
      }
    },
  });

  return response.data;
}