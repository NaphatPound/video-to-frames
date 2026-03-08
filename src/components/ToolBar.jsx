export default function ToolBar({
    frames,
    selectedCount,
    onSelectAll,
    onDeselectAll,
    onInvertSelection,
    onSelectEveryN,
    onToggleBgRemoval,
    bgRemovalEnabled,
    onDownload,
    isProcessing,
}) {
    if (!frames || frames.length === 0) return null;

    const nOptions = [2, 3, 4, 5, 10];

    return (
        <div className="toolbar" id="toolbar">
            <div className="toolbar-section">
                <h3 className="toolbar-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 11 12 14 22 4" />
                        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                    </svg>
                    Selection
                    <span className="badge">{selectedCount} / {frames.length}</span>
                </h3>
                <div className="toolbar-actions">
                    <button className="btn btn-sm" onClick={onSelectAll} disabled={isProcessing} id="select-all-btn">
                        Select All
                    </button>
                    <button className="btn btn-sm" onClick={onDeselectAll} disabled={isProcessing} id="deselect-all-btn">
                        Deselect All
                    </button>
                    <button className="btn btn-sm" onClick={onInvertSelection} disabled={isProcessing} id="invert-btn">
                        Invert
                    </button>
                </div>
            </div>

            <div className="toolbar-section">
                <h3 className="toolbar-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="8" y1="6" x2="21" y2="6" />
                        <line x1="8" y1="12" x2="21" y2="12" />
                        <line x1="8" y1="18" x2="21" y2="18" />
                        <line x1="3" y1="6" x2="3.01" y2="6" />
                        <line x1="3" y1="12" x2="3.01" y2="12" />
                        <line x1="3" y1="18" x2="3.01" y2="18" />
                    </svg>
                    Quick Select
                </h3>
                <div className="toolbar-actions">
                    {nOptions.map((n) => (
                        <button
                            key={n}
                            className="btn btn-sm btn-outline"
                            onClick={() => onSelectEveryN(n)}
                            disabled={isProcessing}
                            id={`select-every-${n}-btn`}
                        >
                            Every {n}{n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}
                        </button>
                    ))}
                </div>
            </div>

            <div className="toolbar-section">
                <h3 className="toolbar-title">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 3l14 9-14 9V3z" />
                    </svg>
                    Options
                </h3>
                <div className="toolbar-actions">
                    <label className="toggle-label" id="bg-removal-toggle">
                        <div className={`toggle-switch ${bgRemovalEnabled ? 'active' : ''}`} onClick={onToggleBgRemoval}>
                            <div className="toggle-knob" />
                        </div>
                        <span>Remove Background</span>
                    </label>
                </div>
            </div>

            <div className="toolbar-section toolbar-download">
                <button
                    className="btn btn-accent btn-lg"
                    onClick={onDownload}
                    disabled={selectedCount === 0 || isProcessing}
                    id="download-btn"
                >
                    {isProcessing ? (
                        <>
                            <span className="spinner" />
                            Processing...
                        </>
                    ) : (
                        <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>
                            Download ZIP ({selectedCount} frames)
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
