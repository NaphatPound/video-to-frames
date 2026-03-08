import { useRef, useEffect } from 'react';

export default function VideoPreview({ file, videoInfo, onRemove }) {
    const videoRef = useRef(null);

    useEffect(() => {
        if (file && videoRef.current) {
            const url = URL.createObjectURL(file);
            videoRef.current.src = url;
            return () => URL.revokeObjectURL(url);
        }
    }, [file]);

    const formatDuration = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="video-preview" id="video-preview">
            <div className="video-container">
                <video ref={videoRef} controls className="video-player" />
            </div>
            <div className="video-info">
                <div className="info-grid">
                    <div className="info-item">
                        <span className="info-label">File</span>
                        <span className="info-value">{videoInfo?.name}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">Duration</span>
                        <span className="info-value">{videoInfo ? formatDuration(videoInfo.duration) : '--'}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">Resolution</span>
                        <span className="info-value">{videoInfo ? `${videoInfo.width}×${videoInfo.height}` : '--'}</span>
                    </div>
                    <div className="info-item">
                        <span className="info-label">Size</span>
                        <span className="info-value">{videoInfo ? formatFileSize(videoInfo.size) : '--'}</span>
                    </div>
                </div>
                <button className="btn btn-ghost" onClick={onRemove} id="remove-video-btn">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Remove Video
                </button>
            </div>
        </div>
    );
}
