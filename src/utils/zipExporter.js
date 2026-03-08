/**
 * ZIP export utility
 * Creates and downloads a ZIP file containing PNG frames
 */
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Create and download a ZIP file from selected frame blobs
 * @param {Array<{blob: Blob, index: number}>} frames - Selected frames
 * @param {string} filename - Output ZIP filename (without extension)
 * @param {function} onProgress - Progress callback (0-1)
 */
export async function downloadFramesAsZip(frames, filename = 'frames', onProgress = () => { }) {
    const zip = new JSZip();
    const folder = zip.folder('frames');

    frames.forEach((frame, i) => {
        const paddedIndex = String(frame.index + 1).padStart(4, '0');
        folder.file(`frame_${paddedIndex}.png`, frame.blob);
    });

    const content = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE' },
        (metadata) => {
            onProgress(metadata.percent / 100);
        }
    );

    saveAs(content, `${filename}.zip`);
}
