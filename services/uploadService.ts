/**
 * Upload Service
 * Handles file uploads to the server (voice clips, etc.)
 */

import { UPLOAD_ENDPOINT, DEMO_MODE } from '../constants';

export interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Uploads a voice clip to the server
 * In DEMO_MODE, returns the data URI directly without uploading
 */
export async function uploadVoiceClip(audioBlob: Blob, username: string): Promise<UploadResult> {
  // In demo mode, convert to data URI and return directly
  if (DEMO_MODE) {
    try {
      const dataUri = await blobToDataUri(audioBlob);
      return { success: true, url: dataUri };
    } catch (error) {
      return { success: false, error: 'Failed to process audio' };
    }
  }

  // Real upload to server
  try {
    const formData = new FormData();
    
    // Generate a unique filename
    const timestamp = Date.now();
    const extension = getExtensionFromMimeType(audioBlob.type);
    const filename = `voice_${username}_${timestamp}.${extension}`;
    
    formData.append('audio', audioBlob, filename);
    formData.append('username', username);
    formData.append('type', 'voice');

    const response = await fetch(UPLOAD_ENDPOINT, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Upload failed with status ${response.status}`);
    }

    const result = await response.json();
    
    return {
      success: true,
      url: result.url || result.path
    };
  } catch (error) {
    console.error('Upload error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed'
    };
  }
}

/**
 * Converts a Blob to a base64 data URI
 */
function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read blob'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Get file extension from MIME type
 */
function getExtensionFromMimeType(mimeType: string): string {
  const mimeToExt: Record<string, string> = {
    'audio/webm': 'webm',
    'audio/webm;codecs=opus': 'webm',
    'audio/ogg': 'ogg',
    'audio/ogg;codecs=opus': 'ogg',
    'audio/mp4': 'm4a',
    'audio/mpeg': 'mp3',
    'audio/wav': 'wav',
  };
  
  return mimeToExt[mimeType] || 'webm';
}

/**
 * Checks if an audio URL is a local upload path
 */
export function isLocalUpload(url: string): boolean {
  return url.startsWith('/uploads/') || url.startsWith('./uploads/');
}

/**
 * Gets the full URL for a local upload
 */
export function getUploadUrl(path: string): string {
  if (path.startsWith('data:')) return path;
  if (path.startsWith('http')) return path;
  return `${UPLOAD_ENDPOINT.replace('/upload', '')}${path}`;
}

