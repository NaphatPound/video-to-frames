/**
 * Background removal utility
 * Wraps @imgly/background-removal for client-side bg removal
 */
import { removeBackground } from '@imgly/background-removal';

/**
 * Remove background from a single image blob
 * @param {Blob} imageBlob - PNG image blob
 * @returns {Promise<Blob>} - PNG blob with transparent background
 */
export async function removeBackgroundFromBlob(imageBlob) {
    const result = await removeBackground(imageBlob, {
        output: { format: 'image/png' },
    });
    return result;
}

/**
 * Remove backgrounds from multiple image blobs with progress tracking
 * @param {Array<Blob>} blobs - Array of PNG blobs
 * @param {function} onProgress - Progress callback (current, total)
 * @returns {Promise<Array<Blob>>} - Array of PNG blobs with transparent backgrounds
 */
export async function removeBackgroundBatch(blobs, onProgress = () => { }) {
    const results = [];

    for (let i = 0; i < blobs.length; i++) {
        onProgress(i, blobs.length);
        const result = await removeBackgroundFromBlob(blobs[i]);
        results.push(result);
    }

    onProgress(blobs.length, blobs.length);
    return results;
}
