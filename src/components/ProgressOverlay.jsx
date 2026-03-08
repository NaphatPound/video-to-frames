export default function ProgressOverlay({ isVisible, progress, label, sublabel }) {
    if (!isVisible) return null;

    const percent = Math.round(progress * 100);

    return (
        <div className="progress-overlay" id="progress-overlay">
            <div className="progress-card">
                <div className="progress-icon">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="spin-icon">
                        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                </div>
                <h3 className="progress-label">{label}</h3>
                {sublabel && <p className="progress-sublabel">{sublabel}</p>}
                <div className="progress-bar-wrapper">
                    <div className="progress-bar" style={{ width: `${percent}%` }} />
                </div>
                <span className="progress-percent">{percent}%</span>
            </div>
        </div>
    );
}
