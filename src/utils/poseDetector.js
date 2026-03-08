/**
 * Pose detection utility using MediaPipe Pose Landmarker
 */
import { PoseLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

let poseLandmarker = null;

// 33 MediaPipe Pose landmark names
export const LANDMARK_NAMES = [
    'nose', 'left_eye_inner', 'left_eye', 'left_eye_outer',
    'right_eye_inner', 'right_eye', 'right_eye_outer',
    'left_ear', 'right_ear',
    'mouth_left', 'mouth_right',
    'left_shoulder', 'right_shoulder',
    'left_elbow', 'right_elbow',
    'left_wrist', 'right_wrist',
    'left_pinky', 'right_pinky',
    'left_index', 'right_index',
    'left_thumb', 'right_thumb',
    'left_hip', 'right_hip',
    'left_knee', 'right_knee',
    'left_ankle', 'right_ankle',
    'left_heel', 'right_heel',
    'left_foot_index', 'right_foot_index',
];

// Bone connections: pairs of landmark indices that form bones
export const BONE_CONNECTIONS = [
    // Torso
    [11, 12], // shoulders
    [11, 23], // left shoulder → left hip
    [12, 24], // right shoulder → right hip
    [23, 24], // hips

    // Left arm
    [11, 13], // left shoulder → left elbow
    [13, 15], // left elbow → left wrist
    [15, 17], // left wrist → left pinky
    [15, 19], // left wrist → left index
    [15, 21], // left wrist → left thumb

    // Right arm
    [12, 14], // right shoulder → right elbow
    [14, 16], // right elbow → right wrist
    [16, 18], // right wrist → right pinky
    [16, 20], // right wrist → right index
    [16, 22], // right wrist → right thumb

    // Left leg
    [23, 25], // left hip → left knee
    [25, 27], // left knee → left ankle
    [27, 29], // left ankle → left heel
    [27, 31], // left ankle → left foot index

    // Right leg
    [24, 26], // right hip → right knee
    [26, 28], // right knee → right ankle
    [28, 30], // right ankle → right heel
    [28, 32], // right ankle → right foot index

    // Face (simplified)
    [0, 1], [0, 4], // nose to eyes
    [1, 2], [2, 3],  // left eye
    [4, 5], [5, 6],  // right eye
    [9, 10], // mouth
];

// Color groups for body parts
export const BONE_COLORS = {
    torso: '#06b6d4',
    leftArm: '#a855f7',
    rightArm: '#ec4899',
    leftLeg: '#22c55e',
    rightLeg: '#f59e0b',
    face: '#8b5cf6',
};

export function getBoneColor(connection) {
    const [a, b] = connection;
    if ([11, 12, 23, 24].includes(a) && [11, 12, 23, 24].includes(b)) return BONE_COLORS.torso;
    if ([11, 13, 15, 17, 19, 21].includes(a) || [11, 13, 15, 17, 19, 21].includes(b)) {
        if (a <= 21 && b <= 21 && (a % 2 === 1 || b % 2 === 1)) return BONE_COLORS.leftArm;
    }
    if ([12, 14, 16, 18, 20, 22].includes(a) || [12, 14, 16, 18, 20, 22].includes(b)) {
        if (a <= 22 && b <= 22) return BONE_COLORS.rightArm;
    }
    if ([23, 25, 27, 29, 31].includes(a) || [23, 25, 27, 29, 31].includes(b)) return BONE_COLORS.leftLeg;
    if ([24, 26, 28, 30, 32].includes(a) || [24, 26, 28, 30, 32].includes(b)) return BONE_COLORS.rightLeg;
    if (a <= 10 && b <= 10) return BONE_COLORS.face;
    return '#ffffff';
}

// Key skeleton joints (skip face detail landmarks for cleaner view)
export const KEY_JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
export const ALL_JOINTS = Array.from({ length: 33 }, (_, i) => i);

/**
 * Initialize the MediaPipe Pose Landmarker
 */
async function initPoseLandmarker() {
    if (poseLandmarker) return poseLandmarker;

    const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task',
            delegate: 'GPU',
        },
        runningMode: 'IMAGE',
        numPoses: 1,
    });

    return poseLandmarker;
}

/**
 * Detect pose landmarks from an image element or blob
 * @param {HTMLImageElement|Blob} source
 * @returns {Promise<Array<{id, name, x, y, z, visibility}>>}
 */
export async function detectPose(source) {
    const landmarker = await initPoseLandmarker();

    let imgElement;
    if (source instanceof Blob) {
        imgElement = await blobToImage(source);
    } else {
        imgElement = source;
    }

    const result = landmarker.detect(imgElement);

    if (!result.landmarks || result.landmarks.length === 0) {
        throw new Error('No pose detected in this image');
    }

    const landmarks = result.landmarks[0].map((lm, i) => ({
        id: i,
        name: LANDMARK_NAMES[i],
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
    }));

    return landmarks;
}

function blobToImage(blob) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(img.src);
            resolve(img);
        };
        img.onerror = reject;
        img.src = URL.createObjectURL(blob);
    });
}

/**
 * Build JSON export object for bone data
 */
export function buildBoneExport(landmarks, frameIndex, timestamp, imageWidth, imageHeight) {
    return {
        version: '1.0',
        app: 'FrameSplit',
        frameIndex,
        timestamp,
        imageWidth,
        imageHeight,
        landmarks,
        connections: BONE_CONNECTIONS,
    };
}
