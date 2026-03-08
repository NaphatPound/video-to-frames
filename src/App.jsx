import { useState, useCallback } from 'react';
import VideoUploader from './components/VideoUploader';
import VideoPreview from './components/VideoPreview';
import FrameExtractor from './components/FrameExtractor';
import FrameGallery from './components/FrameGallery';
import ToolBar from './components/ToolBar';
import ProgressOverlay from './components/ProgressOverlay';
import ImageLightbox from './components/ImageLightbox';
import BoneEditor from './components/BoneEditor';
import { getVideoInfo, extractFrames } from './utils/videoProcessor';
import { removeBackgroundBatch } from './utils/backgroundRemover';
import { downloadFramesAsZip } from './utils/zipExporter';
import './App.css';

function App() {
  const [videoFile, setVideoFile] = useState(null);
  const [videoInfo, setVideoInfo] = useState(null);
  const [frames, setFrames] = useState([]);
  const [selectedIndices, setSelectedIndices] = useState(new Set());
  const [bgRemovalEnabled, setBgRemovalEnabled] = useState(false);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Bone editor state
  const [boneEditorIndex, setBoneEditorIndex] = useState(null);

  // Progress states
  const [isExtracting, setIsExtracting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressSublabel, setProgressSublabel] = useState('');

  const handleVideoSelected = useCallback(async (file) => {
    setVideoFile(file);
    setFrames([]);
    setSelectedIndices(new Set());
    try {
      const info = await getVideoInfo(file);
      setVideoInfo(info);
    } catch (err) {
      console.error('Failed to get video info:', err);
    }
  }, []);

  const handleRemoveVideo = useCallback(() => {
    setVideoFile(null);
    setVideoInfo(null);
    setFrames([]);
    setSelectedIndices(new Set());
  }, []);

  const handleExtract = useCallback(async (fps, removeBg = false, scanBones = false) => {
    if (!videoFile) return;

    setIsExtracting(true);
    setProgress(0);
    setProgressLabel('Extracting Frames');
    setProgressSublabel('Reading video and capturing frames...');

    // Calculate progress segments
    const steps = 1 + (removeBg ? 1 : 0) + (scanBones ? 1 : 0);
    const stepSize = 1 / steps;

    try {
      const extracted = await extractFrames(videoFile, fps, (p) => {
        setProgress(p * stepSize);
        setProgressSublabel(`Captured ${Math.round(p * 100)}% of frames...`);
      });

      let finalFrames = extracted;
      let currentStep = 1;

      if (removeBg) {
        setProgressLabel('Removing Backgrounds');
        setProgressSublabel('Processing frames with AI...');

        const { removeBackgroundFromBlob } = await import('./utils/backgroundRemover');
        const processed = [];

        for (let i = 0; i < finalFrames.length; i++) {
          setProgress(currentStep * stepSize + (i / finalFrames.length) * stepSize);
          setProgressSublabel(`Removing background: frame ${i + 1} of ${finalFrames.length}...`);

          try {
            const newBlob = await removeBackgroundFromBlob(finalFrames[i].blob);
            const dataUrl = URL.createObjectURL(newBlob);
            processed.push({
              ...finalFrames[i],
              blob: newBlob,
              dataUrl,
              bgRemoved: true,
            });
          } catch {
            processed.push(finalFrames[i]);
          }
        }

        finalFrames = processed;
        currentStep++;
      }

      if (scanBones) {
        setProgressLabel('Scanning Bones');
        setProgressSublabel('Detecting poses with MediaPipe...');

        const { detectPose } = await import('./utils/poseDetector');

        for (let i = 0; i < finalFrames.length; i++) {
          setProgress(currentStep * stepSize + (i / finalFrames.length) * stepSize);
          setProgressSublabel(`Scanning bones: frame ${i + 1} of ${finalFrames.length}...`);

          try {
            const landmarks = await detectPose(finalFrames[i].blob);
            finalFrames[i] = { ...finalFrames[i], landmarks };
          } catch {
            // No pose detected for this frame, skip
            finalFrames[i] = { ...finalFrames[i], landmarks: null };
          }
        }
      }

      setFrames(finalFrames);
      setSelectedIndices(new Set(finalFrames.map((f) => f.index)));
    } catch (err) {
      console.error('Failed to extract frames:', err);
      alert('Failed to extract frames. Please try a different video.');
    } finally {
      setIsExtracting(false);
    }
  }, [videoFile]);

  const handleToggleFrame = useCallback((index) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIndices(new Set(frames.map((f) => f.index)));
  }, [frames]);

  const handleDeselectAll = useCallback(() => {
    setSelectedIndices(new Set());
  }, []);

  const handleInvertSelection = useCallback(() => {
    setSelectedIndices((prev) => {
      const next = new Set();
      frames.forEach((f) => {
        if (!prev.has(f.index)) next.add(f.index);
      });
      return next;
    });
  }, [frames]);

  const handleSelectEveryN = useCallback((n) => {
    const next = new Set();
    frames.forEach((f, i) => {
      if (i % n === 0) next.add(f.index);
    });
    setSelectedIndices(next);
  }, [frames]);

  const handleToggleBgRemoval = useCallback(() => {
    setBgRemovalEnabled((prev) => !prev);
  }, []);

  const handleViewFrame = useCallback((idx) => {
    setLightboxIndex(idx);
  }, []);

  const handleCloseLightbox = useCallback(() => {
    setLightboxIndex(null);
  }, []);

  const handleNavigateLightbox = useCallback((idx) => {
    setLightboxIndex(idx);
  }, []);

  const handleOpenBoneEditor = useCallback((idx) => {
    setLightboxIndex(null); // close lightbox if open
    setBoneEditorIndex(idx);
  }, []);

  const handleCloseBoneEditor = useCallback(() => {
    setBoneEditorIndex(null);
  }, []);

  const handleSaveBones = useCallback((landmarks) => {
    if (boneEditorIndex === null) return;
    setFrames((prev) => {
      const updated = [...prev];
      updated[boneEditorIndex] = { ...updated[boneEditorIndex], landmarks };
      return updated;
    });
  }, [boneEditorIndex]);

  const handleDownload = useCallback(async () => {
    const selectedFrames = frames.filter((f) => selectedIndices.has(f.index));
    if (selectedFrames.length === 0) return;

    setIsProcessing(true);
    setProgress(0);

    try {
      let framesToExport = selectedFrames;

      if (bgRemovalEnabled) {
        setProgressLabel('Removing Backgrounds');
        setProgressSublabel('This may take a while for many frames...');

        const blobs = selectedFrames.map((f) => f.blob);
        const processedBlobs = await removeBackgroundBatch(blobs, (current, total) => {
          setProgress(current / total * 0.8);
          setProgressSublabel(`Processing frame ${current + 1} of ${total}...`);
        });

        framesToExport = selectedFrames.map((f, i) => ({
          ...f,
          blob: processedBlobs[i],
        }));
      }

      setProgressLabel('Creating ZIP');
      setProgressSublabel('Compressing frames...');

      const baseName = videoInfo?.name?.replace(/\.[^.]+$/, '') || 'frames';
      await downloadFramesAsZip(framesToExport, baseName, (p) => {
        setProgress(bgRemovalEnabled ? 0.8 + p * 0.2 : p);
      });
    } catch (err) {
      console.error('Failed to process:', err);
      alert('Failed to process frames. Please try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  }, [frames, selectedIndices, bgRemovalEnabled, videoInfo]);

  const showProgress = isExtracting || isProcessing;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="url(#logoGradient)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <defs>
                <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <h1>FrameSplit</h1>
          </div>
          <p className="header-tagline">Extract, select & export video frames as PNG</p>
        </div>
      </header>

      <main className="app-main">
        {!videoFile ? (
          <section className="section upload-section">
            <VideoUploader onVideoSelected={handleVideoSelected} />
          </section>
        ) : (
          <>
            <section className="section">
              <VideoPreview
                file={videoFile}
                videoInfo={videoInfo}
                onRemove={handleRemoveVideo}
              />
            </section>

            <section className="section">
              <FrameExtractor
                videoInfo={videoInfo}
                onExtract={handleExtract}
                isExtracting={isExtracting}
              />
            </section>

            {frames.length > 0 && (
              <>
                <section className="section">
                  <ToolBar
                    frames={frames}
                    selectedCount={selectedIndices.size}
                    onSelectAll={handleSelectAll}
                    onDeselectAll={handleDeselectAll}
                    onInvertSelection={handleInvertSelection}
                    onSelectEveryN={handleSelectEveryN}
                    onToggleBgRemoval={handleToggleBgRemoval}
                    bgRemovalEnabled={bgRemovalEnabled}
                    onDownload={handleDownload}
                    isProcessing={isProcessing}
                  />
                </section>

                <section className="section">
                  <FrameGallery
                    frames={frames}
                    selectedIndices={selectedIndices}
                    onToggleFrame={handleToggleFrame}
                    onViewFrame={handleViewFrame}
                    onScanBones={handleOpenBoneEditor}
                  />
                </section>
              </>
            )}
          </>
        )}
      </main>

      <footer className="app-footer">
        <p>FrameSplit — All processing happens in your browser. No data is uploaded.</p>
      </footer>

      <ProgressOverlay
        isVisible={showProgress}
        progress={progress}
        label={progressLabel}
        sublabel={progressSublabel}
      />

      {lightboxIndex !== null && (
        <ImageLightbox
          frames={frames}
          currentIndex={lightboxIndex}
          onClose={handleCloseLightbox}
          onNavigate={handleNavigateLightbox}
          onScanBones={handleOpenBoneEditor}
        />
      )}

      {boneEditorIndex !== null && frames[boneEditorIndex] && (
        <BoneEditor
          frame={frames[boneEditorIndex]}
          onClose={handleCloseBoneEditor}
          onSave={handleSaveBones}
        />
      )}
    </div>
  );
}

export default App;
