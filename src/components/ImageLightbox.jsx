import { useEffect, useCallback, useState } from 'react';
import { removeBackgroundFromBlob } from '../utils/backgroundRemover';

export default function ImageLightbox({ frames, currentIndex, onClose, onNavigate, onScanBones }) {
    const [bgRemovedUrl, setBgRemovedUrl] = useState(null);
    const [isRemovingBg, setIsRemovingBg] = useState(false);
    const [showOriginal, setShowOriginal] = useState(true);

    const frame = frames[currentIndex];

    // Reset bg removal state when navigating
    useEffect(() => {
        setBgRemovedUrl(null);
        setIsRemovingBg(false);
        setShowOriginal(true);
    }, [currentIndex]);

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

            {/* Image + controls */}
            <div className="lightbox-content">
                <div className="lightbox-image-wrapper">
                    <img
                        src={displayUrl}
                        alt={`Frame ${frame.index + 1}`}
                        className="lightbox-image"
                        style={!showOriginal && bgRemovedUrl ? { background: 'repeating-conic-gradient(#808080 0% 25%, #606060 0% 50%) 50% / 20px 20px' } : {}}
                    />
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
                                <>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Re-run
                                </>
                            ) : (
                                <>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                        <circle cx="8.5" cy="8.5" r="1.5" />
                                        <path d="M21 15l-5-5L5 21" />
                                    </svg>
                                    Remove BG
                                </>
                            )}
                        </button>
                        <button
                            className="btn btn-sm btn-scan-bones"
                            onClick={() => onScanBones(currentIndex)}
                            id="lightbox-scan-bones"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="5" r="3" />
                                <line x1="12" y1="8" x2="12" y2="16" />
                                <line x1="8" y1="12" x2="16" y2="12" />
                                <line x1="12" y1="16" x2="8" y2="22" />
                                <line x1="12" y1="16" x2="16" y2="22" />
                            </svg>
                            Scan Bones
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
