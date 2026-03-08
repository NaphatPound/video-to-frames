import { useEffect, useCallback, useState, useRef } from 'react';
import { removeBackgroundFromBlob } from '../utils/backgroundRemover';
import { BONE_CONNECTIONS, getBoneColor, KEY_JOINTS } from '../utils/poseDetector';

export default function ImageLightbox({ frames, currentIndex, onClose, onNavigate, onScanBones }) {
    const [bgRemovedUrl, setBgRemovedUrl] = useState(null);
    const [isRemovingBg, setIsRemovingBg] = useState(false);
    const [showOriginal, setShowOriginal] = useState(true);
    const [showBones, setShowBones] = useState(true);
    const canvasRef = useRef(null);
    const imgRef = useRef(null);

    const frame = frames[currentIndex];
    const hasBones = frame && frame.landmarks && Array.isArray(frame.landmarks) && frame.landmarks.length > 0;

    // Reset bg removal state when navigating
    useEffect(() => {
        setBgRemovedUrl(null);
        setIsRemovingBg(false);
        setShowOriginal(true);
    }, [currentIndex]);

    // Draw bone overlay on canvas — sized to match the <img> element exactly
    const drawBones = useCallback(() => {
        const canvas = canvasRef.current;
        const img = imgRef.current;
        if (!canvas || !img) return;

        if (!hasBones || !showBones) {
            canvas.width = 0;
            canvas.height = 0;
            return;
        }

        // Match canvas to the actual rendered image size
        const w = img.clientWidth;
        const h = img.clientHeight;
        if (w === 0 || h === 0) return;

        canvas.width = w;
        canvas.height = h;

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);

        const landmarks = frame.landmarks;

        // Draw bones
        BONE_CONNECTIONS.forEach((conn) => {
            const [a, b] = conn;
            const la = landmarks[a];
            const lb = landmarks[b];
            if (!la || !lb) return;
            if (la.visibility < 0.3 && lb.visibility < 0.3) return;

            ctx.beginPath();
            ctx.moveTo(la.x * w, la.y * h);
            ctx.lineTo(lb.x * w, lb.y * h);
            ctx.strokeStyle = getBoneColor(conn);
            ctx.lineWidth = 2.5;
            ctx.globalAlpha = Math.min(la.visibility, lb.visibility, 0.85);
            ctx.stroke();
            ctx.globalAlpha = 1;
        });

        // Draw joints
        KEY_JOINTS.forEach((i) => {
            const lm = landmarks[i];
            if (!lm || lm.visibility < 0.2) return;

            const px = lm.x * w;
            const py = lm.y * h;

            ctx.beginPath();
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fillStyle = '#a855f7';
            ctx.fill();
        });
    }, [frame, hasBones, showBones]);

    // Redraw when image loads, resizes, or state changes
    useEffect(() => {
        const img = imgRef.current;
        if (!img) return;

        const onLoad = () => drawBones();
        img.addEventListener('load', onLoad);

        const observer = new ResizeObserver(() => drawBones());
        observer.observe(img);

        if (img.complete) drawBones();

        return () => {
            img.removeEventListener('load', onLoad);
            observer.disconnect();
        };
    }, [drawBones, currentIndex]);

    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Escape') onClose();
        if (e.key === 'ArrowLeft' && currentIndex > 0) onNavigate(currentIndex - 1);
        if (e.key === 'ArrowRight' && currentIndex < frames.length - 1) onNavigate(currentIndex + 1);
    }, [currentIndex, frames.length, onClose, onNavigate]);

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [handleKeyDown]);

    const handleRemoveBg = async () => {
        if (isRemovingBg || !frame) return;
        setIsRemovingBg(true);
        try {
            const resultBlob = await removeBackgroundFromBlob(frame.blob);
            const url = URL.createObjectURL(resultBlob);
            setBgRemovedUrl(url);
            setShowOriginal(false);
        } catch (err) {
            console.error('Background removal failed:', err);
            alert('Background removal failed. Please try again.');
        } finally {
            setIsRemovingBg(false);
        }
    };

    const handleBackdropClick = (e) => {
        if (e.target.classList.contains('lightbox-backdrop')) {
            onClose();
        }
    };

    if (!frame) return null;

    const displayUrl = !showOriginal && bgRemovedUrl ? bgRemovedUrl : frame.dataUrl;
    const hasPrev = currentIndex > 0;
    const hasNext = currentIndex < frames.length - 1;

    return (
        <div className="lightbox-backdrop" onClick={handleBackdropClick} id="lightbox">
            {/* Close button */}
            <button className="lightbox-close" onClick={onClose} id="lightbox-close">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>

            {/* Previous arrow */}
            {hasPrev && (
                <button
                    className="lightbox-nav lightbox-prev"
                    onClick={() => onNavigate(currentIndex - 1)}
                    id="lightbox-prev"
                >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15 18 9 12 15 6" />
                    </svg>
                </button>
            )}

            {/* Image + bone overlay + controls */}
            <div className="lightbox-content">
                <div className="lightbox-image-wrapper">
                    {/* Inner container: image + canvas stacked together */}
                    <div className="lightbox-image-container">
                        <img
                            ref={imgRef}
                            src={displayUrl}
                            alt={`Frame ${frame.index + 1}`}
                            className="lightbox-image"
                            style={!showOriginal && bgRemovedUrl ? { background: 'repeating-conic-gradient(#808080 0% 25%, #606060 0% 50%) 50% / 20px 20px' } : {}}
                        />
                        {hasBones && showBones && (
                            <canvas
                                ref={canvasRef}
                                className="lightbox-bone-canvas"
                            />
                        )}
                    </div>
                </div>

                {/* Bottom toolbar */}
                <div className="lightbox-toolbar">
                    <div className="lightbox-info">
                        <span className="lightbox-frame-num">Frame #{frame.index + 1}</span>
                        <span className="lightbox-frame-time">
                            {Math.floor(frame.timestamp / 60)}:{Math.floor(frame.timestamp % 60).toString().padStart(2, '0')}.{Math.floor((frame.timestamp % 1) * 100).toString().padStart(2, '0')}
                        </span>
                        <span className="lightbox-counter">{currentIndex + 1} / {frames.length}</span>
                    </div>

                    <div className="lightbox-actions">
                        {bgRemovedUrl && (
                            <div className="lightbox-toggle-group">
                                <button
                                    className={`btn btn-sm ${showOriginal ? 'btn-active' : ''}`}
                                    onClick={() => setShowOriginal(true)}
                                >
                                    Original
                                </button>
                                <button
                                    className={`btn btn-sm ${!showOriginal ? 'btn-active' : ''}`}
                                    onClick={() => setShowOriginal(false)}
                                >
                                    No BG
                                </button>
                            </div>
                        )}

                        <button
                            className="btn btn-sm btn-remove-bg"
                            onClick={handleRemoveBg}
                            disabled={isRemovingBg}
                            id="lightbox-remove-bg"
                        >
                            {isRemovingBg ? (
                                <>
                                    <span className="spinner" />
                                    Removing...
                                </>
                            ) : bgRemovedUrl ? (
                                <>✓ Re-run</>
                            ) : (
                                <>🖼 Remove BG</>
                            )}
                        </button>

                        {hasBones && (
                            <button
                                className={`btn btn-sm ${showBones ? 'btn-bones-active' : 'btn-bones-inactive'}`}
                                onClick={() => setShowBones(!showBones)}
                                id="lightbox-toggle-bones"
                            >
                                🦴 {showBones ? 'Hide' : 'Show'}
                            </button>
                        )}

                        <button
                            className="btn btn-sm btn-scan-bones"
                            onClick={() => onScanBones(currentIndex)}
                            id="lightbox-scan-bones"
                        >
                            ✏️ {hasBones ? 'Edit' : 'Scan'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Next arrow */}
            {hasNext && (
                <button
                    className="lightbox-nav lightbox-next"
                    onClick={() => onNavigate(currentIndex + 1)}
                    id="lightbox-next"
                >
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                    </svg>
                </button>
            )}
        </div>
    );
}
