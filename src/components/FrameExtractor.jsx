import { useState } from 'react';
import { calculateFrameCount } from '../utils/videoProcessor';

export default function FrameExtractor({ videoInfo, onExtract, isExtracting }) {
    const [fps, setFps] = useState(1);
    const [removeBg, setRemoveBg] = useState(false);
    const [scanBones, setScanBones] = useState(false);

    const fpsOptions = [
        { value: 0.5, label: '1 frame every 2 sec' },
        { value: 1, label: '1 frame per second' },
        { value: 2, label: '2 frames per second' },
        { value: 3, label: '3 frames per second' },
        { value: 5, label: '5 frames per second' },
        { value: 10, label: '10 frames per second' },
        { value: 15, label: '15 frames per second' },
        { value: 24, label: '24 frames per second' },
        { value: 30, label: '30 frames per second' },
    ];

    const estimatedFrames = videoInfo ? calculateFrameCount(videoInfo.duration, fps) : 0;

    const extras = [removeBg && 'Remove BG', scanBones && 'Scan Bones'].filter(Boolean);
    const btnLabel = extras.length > 0
        ? `Extract Frames (+ ${extras.join(' + ')})`
        : 'Extract Frames';

    return (
        <div className="frame-extractor" id="frame-extractor">
            <h3 className="section-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="2" />
                    <line x1="7" y1="2" x2="7" y2="22" />
                    <line x1="17" y1="2" x2="17" y2="22" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                </svg>
                Frame Extraction
            </h3>

            <div className="extractor-controls">
                <div className="control-group">
                    <label className="control-label">Extraction Rate</label>
                    <select
                        className="select-input"
                        value={fps}
                        onChange={(e) => setFps(Number(e.target.value))}
                        disabled={isExtracting}
                        id="fps-select"
                    >
                        {fpsOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="frame-estimate">
                    <span className="estimate-label">Estimated frames:</span>
                    <span className="estimate-value">{estimatedFrames}</span>
                </div>

                <div className="control-group">
                    <label className="control-label">Processing Options</label>
                    <label className="toggle-label" id="pre-extract-bg-toggle">
                        <div
                            className={`toggle-switch ${removeBg ? 'active' : ''}`}
                            onClick={() => !isExtracting && setRemoveBg(!removeBg)}
                        >
                            <div className="toggle-knob" />
                        </div>
                        <span>Remove BG on extract</span>
                    </label>
                    <label className="toggle-label" id="pre-extract-bones-toggle">
                        <div
                            className={`toggle-switch ${scanBones ? 'active' : ''}`}
                            onClick={() => !isExtracting && setScanBones(!scanBones)}
                        >
                            <div className="toggle-knob" />
                        </div>
                        <span>Scan Bones on extract</span>
                    </label>
                    {(removeBg || scanBones) && (
                        <span className="bg-hint">
                            ⚠ {[removeBg && 'BG removal', scanBones && 'bone scanning'].filter(Boolean).join(' & ')} adds processing time per frame
                        </span>
                    )}
                </div>

                <button
                    className="btn btn-primary btn-lg"
                    onClick={() => onExtract(fps, removeBg, scanBones)}
                    disabled={isExtracting || !videoInfo}
                    id="extract-btn"
                >
                    {isExtracting ? (
                        <>
                            <span className="spinner" />
                            Extracting...
                        </>
                    ) : (
                        <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="5 3 19 12 5 21 5 3" />
                            </svg>
                            {btnLabel}
                        </>
                    )}
                </button>
            </div>
        </div>
    );
}
