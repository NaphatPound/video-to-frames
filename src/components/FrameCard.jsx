export default function FrameCard({ frame, isSelected, onToggle, onView, onScanBones }) {
    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return `${m}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
    };

    const handleCheckboxClick = (e) => {
        e.stopPropagation();
        onToggle();
    };

    const handleBoneClick = (e) => {
        e.stopPropagation();
        onScanBones();
    };

    const handleViewClick = () => {
        onView();
    };

    return (
        <div
            className={`frame-card ${isSelected ? 'selected' : ''}`}
            id={`frame-card-${frame.index}`}
        >
            <div className="frame-thumb-wrapper" onClick={handleViewClick}>
                <img
                    src={frame.dataUrl}
                    alt={`Frame ${frame.index + 1}`}
                    className="frame-thumb"
                    loading="lazy"
                />
                <div className="frame-view-hint">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 3h6v6" />
                        <path d="M9 21H3v-6" />
                        <path d="M21 3l-7 7" />
                        <path d="M3 21l7-7" />
                    </svg>
                </div>
            </div>
            <div className="frame-meta">
                <div className="frame-meta-left">
                    <div className="frame-checkbox-inline" onClick={handleCheckboxClick}>
                        {isSelected ? (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="2" y="2" width="20" height="20" rx="4" />
                                <polyline points="6 12 10 16 18 8" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="2" y="2" width="20" height="20" rx="4" />
                            </svg>
                        )}
                    </div>
                    <span className="frame-number">#{frame.index + 1}</span>
                </div>
                <div className="frame-meta-right">
                    <button className={`frame-bone-btn ${frame.landmarks ? 'has-bones' : ''}`} onClick={handleBoneClick} title={frame.landmarks ? 'Edit Bones' : 'Scan Bones'}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="5" r="3" />
                            <line x1="12" y1="8" x2="12" y2="16" />
                            <line x1="8" y1="12" x2="16" y2="12" />
                            <line x1="12" y1="16" x2="8" y2="22" />
                            <line x1="12" y1="16" x2="16" y2="22" />
                        </svg>
                    </button>
                    <span className="frame-time">{formatTime(frame.timestamp)}</span>
                </div>
            </div>
        </div>
    );
}

