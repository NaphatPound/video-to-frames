import FrameCard from './FrameCard';

export default function FrameGallery({ frames, selectedIndices, onToggleFrame, onViewFrame, onScanBones }) {
    if (!frames || frames.length === 0) return null;

    return (
        <div className="frame-gallery" id="frame-gallery">
            <div className="gallery-grid">
                {frames.map((frame, idx) => (
                    <FrameCard
                        key={frame.index}
                        frame={frame}
                        isSelected={selectedIndices.has(frame.index)}
                        onToggle={() => onToggleFrame(frame.index)}
                        onView={() => onViewFrame(idx)}
                        onScanBones={() => onScanBones(idx)}
                    />
                ))}
            </div>
        </div>
    );
}
