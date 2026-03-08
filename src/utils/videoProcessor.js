/**
 * Video frame extraction utility
 * Uses HTML5 Canvas + Video element to extract frames from uploaded videos
 */

/**
 * Get video metadata (duration, fps estimate, resolution)
 */
export function getVideoInfo(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;

    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
        name: file.name,
        size: file.size,
      });
    };

    video.onerror = () => reject(new Error('Failed to load video metadata'));
    video.src = URL.createObjectURL(file);
  });
}

/**
 * Extract frames from a video file
 * @param {File} file - Video file
 * @param {number} fps - Frames per second to extract (default 1)
 * @param {function} onProgress - Progress callback (0-1)
 * @returns {Promise<Array<{blob: Blob, dataUrl: string, timestamp: number, index: number}>>}
 */
export async function extractFrames(file, fps = 1, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const frames = [];
    let currentTime = 0;
    const interval = 1 / fps;

    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      const duration = video.duration;
      const totalFrames = Math.floor(duration * fps);

      const seekToNext = () => {
        if (currentTime >= duration) {
          onProgress(1);
          resolve(frames);
          URL.revokeObjectURL(video.src);
          return;
        }

        video.currentTime = currentTime;
      };

      video.onseeked = () => {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          const dataUrl = canvas.toDataURL('image/png');
          frames.push({
            blob,
            dataUrl,
            timestamp: currentTime,
            index: frames.length,
          });

          onProgress(Math.min(frames.length / totalFrames, 0.99));
          currentTime += interval;
          seekToNext();
        }, 'image/png');
      };

      seekToNext();
    };

    video.onerror = () => {
      reject(new Error('Failed to process video'));
      URL.revokeObjectURL(video.src);
    };

    video.src = URL.createObjectURL(file);
  });
}

/**
 * Calculate expected frame count for given settings
 */
export function calculateFrameCount(duration, fps) {
  return Math.floor(duration * fps);
}
