import { useState, useRef, useEffect, useCallback } from 'react';
import {
    detectPose,
    BONE_CONNECTIONS,
    LANDMARK_NAMES,
    getBoneColor,
    KEY_JOINTS,
    buildBoneExport,
} from '../utils/poseDetector';

export default function BoneEditor({ frame, onClose, onSave }) {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [landmarks, setLandmarks] = useState(null);
    const [originalLandmarks, setOriginalLandmarks] = useState(null);
    const [isDetecting, setIsDetecting] = useState(false);
    const [dragIndex, setDragIndex] = useState(null);
    const [showAllJoints, setShowAllJoints] = useState(false);
    const [imgLoaded, setImgLoaded] = useState(false);
    const imgRef = useRef(null);
    const scaleRef = useRef({ sx: 1, sy: 1, ox: 0, oy: 0 });

    // Load the frame image
    useEffect(() => {
        const img = new Image();
        img.onload = () => {
            imgRef.current = img;
            setImgLoaded(true);
        };
        img.src = frame.dataUrl;
    }, [frame.dataUrl]);

    // Auto-load pre-scanned landmarks if available
    useEffect(() => {
        if (frame.landmarks && Array.isArray(frame.landmarks) && frame.landmarks.length > 0) {
            setLandmarks(frame.landmarks);
            setOriginalLandmarks(JSON.parse(JSON.stringify(frame.landmarks)));
        }
    }, [frame.landmarks]);

    // Compute canvas size + scale on resize
    const computeLayout = useCallback(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        const img = imgRef.current;
        if (!canvas || !container || !img) return;

        const cw = container.clientWidth;
        const ch = container.clientHeight;
        canvas.width = cw;
        canvas.height = ch;

        const imgAspect = img.width / img.height;
        const canvasAspect = cw / ch;

        let drawW, drawH, ox, oy;
        if (imgAspect > canvasAspect) {
            drawW = cw;
            drawH = cw / imgAspect;
            ox = 0;
            oy = (ch - drawH) / 2;
        } else {
            drawH = ch;
            drawW = ch * imgAspect;
            ox = (cw - drawW) / 2;
            oy = 0;
        }

        scaleRef.current = { sx: drawW, sy: drawH, ox, oy };
    }, []);

    // Draw everything
    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        const img = imgRef.current;
        if (!canvas || !img) return;

        const ctx = canvas.getContext('2d');
        const { sx, sy, ox, oy } = scaleRef.current;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw image
        ctx.drawImage(img, ox, oy, sx, sy);

        if (!landmarks) return;

        // Draw bones
        BONE_CONNECTIONS.forEach((conn) => {
            const [a, b] = conn;
            const la = landmarks[a];
            const lb = landmarks[b];
            if (!la || !lb) return;
            if (la.visibility < 0.3 && lb.visibility < 0.3) return;

            const ax = ox + la.x * sx;
            const ay = oy + la.y * sy;
            const bx = ox + lb.x * sx;
            const by = oy + lb.y * sy;

            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.strokeStyle = getBoneColor(conn);
            ctx.lineWidth = 3;
            ctx.globalAlpha = Math.min(la.visibility, lb.visibility, 1);
            ctx.stroke();
            ctx.globalAlpha = 1;
        });

        // Draw joints
        const jointSet = showAllJoints ? landmarks.map((_, i) => i) : KEY_JOINTS;
        jointSet.forEach((i) => {
            const lm = landmarks[i];
            if (!lm || lm.visibility < 0.2) return;

            const px = ox + lm.x * sx;
            const py = oy + lm.y * sy;
            const radius = dragIndex === i ? 8 : 6;

            // Outer ring
            ctx.beginPath();
            ctx.arc(px, py, radius + 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fill();

            // Inner circle
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fillStyle = dragIndex === i ? '#f59e0b' : '#ffffff';
            ctx.fill();

            // Center dot
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fillStyle = dragIndex === i ? '#ffffff' : '#a855f7';
            ctx.fill();
        });
    }, [landmarks, dragIndex, showAllJoints]);

    // Redraw on state changes
    useEffect(() => {
        if (imgLoaded) {
            computeLayout();
            draw();
        }
    }, [imgLoaded, landmarks, dragIndex, showAllJoints, computeLayout, draw]);

    // Handle resize
    useEffect(() => {
        const handleResize = () => {
            computeLayout();
            draw();
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [computeLayout, draw]);

    // Close on Escape
    useEffect(() => {
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [onClose]);

    // Find closest joint to a point
    const findClosestJoint = (px, py) => {
        if (!landmarks) return -1;
        const { sx, sy, ox, oy } = scaleRef.current;
        const jointSet = showAllJoints ? landmarks.map((_, i) => i) : KEY_JOINTS;

        let minDist = 20; // max grab distance in pixels
        let closestIdx = -1;

        jointSet.forEach((i) => {
            const lm = landmarks[i];
            if (!lm || lm.visibility < 0.2) return;
            const jx = ox + lm.x * sx;
            const jy = oy + lm.y * sy;
            const d = Math.hypot(px - jx, py - jy);
            if (d < minDist) {
                minDist = d;
                closestIdx = i;
            }
        });

        return closestIdx;
    };

    const getCanvasPos = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top,
        };
    };

    const handlePointerDown = (e) => {
        const pos = getCanvasPos(e);
        const idx = findClosestJoint(pos.x, pos.y);
        if (idx >= 0) {
            setDragIndex(idx);
            e.preventDefault();
        }
    };

    const handlePointerMove = (e) => {
        if (dragIndex === null || dragIndex < 0) return;
        const pos = getCanvasPos(e);
        const { sx, sy, ox, oy } = scaleRef.current;

        setLandmarks((prev) => {
            const updated = [...prev];
            updated[dragIndex] = {
                ...updated[dragIndex],
                x: (pos.x - ox) / sx,
                y: (pos.y - oy) / sy,
            };
            return updated;
        });
        e.preventDefault();
    };

    const handlePointerUp = () => {
        setDragIndex(null);
    };

    // Scan pose
    const handleScanPose = async () => {
        setIsDetecting(true);
        try {
            const detected = await detectPose(frame.blob);
            setLandmarks(detected);
            setOriginalLandmarks(JSON.parse(JSON.stringify(detected)));
        } catch (err) {
            console.error('Pose detection failed:', err);
            alert('No pose detected in this image. Try a frame with a visible person.');
        } finally {
            setIsDetecting(false);
        }
    };

    // Reset to original
    const handleReset = () => {
        if (originalLandmarks) {
            setLandmarks(JSON.parse(JSON.stringify(originalLandmarks)));
        }
    };

    // Export JSON
    const handleExport = () => {
        if (!landmarks) return;
        const img = imgRef.current;
        const data = buildBoneExport(
            landmarks, frame.index, frame.timestamp,
            img?.width || 0, img?.height || 0
        );
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bones_frame_${String(frame.index + 1).padStart(4, '0')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // Import JSON
    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            try {
                const text = await file.text();
                const data = JSON.parse(text);
                if (data.landmarks && Array.isArray(data.landmarks)) {
                    setLandmarks(data.landmarks);
                    setOriginalLandmarks(JSON.parse(JSON.stringify(data.landmarks)));
                } else {
                    alert('Invalid bone JSON file');
                }
            } catch {
                alert('Failed to parse JSON file');
            }
        };
        input.click();
    };

    return (
        <div className="bone-editor-backdrop" id="bone-editor">
            {/* Sidebar */}
            <div className="bone-sidebar">
                <div className="bone-sidebar-header">
                    <h3>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="5" r="3" />
                            <line x1="12" y1="8" x2="12" y2="16" />
                            <line x1="8" y1="12" x2="16" y2="12" />
                            <line x1="12" y1="16" x2="8" y2="22" />
                            <line x1="12" y1="16" x2="16" y2="22" />
                        </svg>
                        Bone Scanner
                    </h3>
                    <span className="bone-frame-label">Frame #{frame.index + 1}</span>
                </div>

                <div className="bone-sidebar-actions">
                    <button
                        className="btn btn-primary"
                        onClick={handleScanPose}
                        disabled={isDetecting}
                        id="scan-pose-btn"
                    >
                        {isDetecting ? (
                            <><span className="spinner" /> Scanning...</>
                        ) : (
                            <>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="11" cy="11" r="8" />
                                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                                Scan Pose
                            </>
                        )}
                    </button>

                    {landmarks && (
                        <>
                            <button className="btn btn-sm" onClick={handleReset} id="reset-bones-btn">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="1 4 1 10 7 10" />
                                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
                                </svg>
                                Reset
                            </button>

                            <div className="bone-toggle-row">
                                <label className="toggle-label">
                                    <div
                                        className={`toggle-switch ${showAllJoints ? 'active' : ''}`}
                                        onClick={() => setShowAllJoints(!showAllJoints)}
                                    >
                                        <div className="toggle-knob" />
                                    </div>
                                    <span>Show all 33 joints</span>
                                </label>
                            </div>

                            <hr className="bone-divider" />

                            <button className="btn btn-primary btn-sm" onClick={() => { onSave(landmarks); onClose(); }} id="save-bones-btn">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                    <polyline points="17 21 17 13 7 13 7 21" />
                                    <polyline points="7 3 7 8 15 8" />
                                </svg>
                                Save
                            </button>

                            <button className="btn btn-accent btn-sm" onClick={handleExport} id="export-bones-btn">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                                Export JSON
                            </button>

                            <button className="btn btn-sm btn-outline" onClick={handleImport} id="import-bones-btn">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="17 8 12 3 7 8" />
                                    <line x1="12" y1="3" x2="12" y2="15" />
                                </svg>
                                Import JSON
                            </button>
                        </>
                    )}
                </div>

                {/* Joint list */}
                {landmarks && (
                    <div className="bone-joint-list">
                        <h4>Joints</h4>
                        <div className="joint-list-scroll">
                            {(showAllJoints ? landmarks : landmarks.filter((_, i) => KEY_JOINTS.includes(i))).map((lm) => (
                                <div
                                    key={lm.id}
                                    className={`joint-item ${dragIndex === lm.id ? 'active' : ''}`}
                                    onMouseEnter={() => setDragIndex(lm.id)}
                                    onMouseLeave={() => setDragIndex(null)}
                                >
                                    <span className="joint-name">{lm.name.replace(/_/g, ' ')}</span>
                                    <span className="joint-coords">
                                        ({lm.x.toFixed(3)}, {lm.y.toFixed(3)})
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <button className="btn btn-ghost bone-close-btn" onClick={onClose} id="close-bone-editor">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    Close
                </button>
            </div>

            {/* Canvas area */}
            <div className="bone-canvas-area" ref={containerRef}>
                <canvas
                    ref={canvasRef}
                    className="bone-canvas"
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onMouseLeave={handlePointerUp}
                    onTouchStart={handlePointerDown}
                    onTouchMove={handlePointerMove}
                    onTouchEnd={handlePointerUp}
                />
                {!landmarks && !isDetecting && (
                    <div className="bone-canvas-hint">
                        <p>Click <strong>"Scan Pose"</strong> to detect bones</p>
                        <p className="hint-sub">or import a JSON file with bone data</p>
                    </div>
                )}
            </div>
        </div>
    );
}
