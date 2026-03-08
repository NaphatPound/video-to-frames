import { useState, useRef } from 'react';

export default function VideoUploader({ onVideoSelected }) {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const acceptedFormats = '.mp4,.webm,.mov,.avi,.mkv,.m4v';

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('video/')) {
            onVideoSelected(file);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            onVideoSelected(file);
        }
    };

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <div
            className={`upload-zone ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleClick}
            id="upload-zone"
        >
            <input
                ref={fileInputRef}
                type="file"
                accept={acceptedFormats}
                onChange={handleFileChange}
                style={{ display: 'none' }}
                id="file-input"
            />
            <div className="upload-icon">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
            </div>
            <h3 className="upload-title">Drop your video here</h3>
            <p className="upload-subtitle">or click to browse files</p>
            <p className="upload-formats">MP4, WebM, MOV, AVI, MKV</p>
        </div>
    );
}
