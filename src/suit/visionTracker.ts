import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
  PoseLandmarker,
} from '@mediapipe/tasks-vision';
import { detectHandGesture } from './gestures';
import type { FaceData, HandData, Point2D, PoseData, TrackingFrame } from './types';

const WASM_ROOT =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';

const HAND_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const POSE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

// MediaPipe's Emscripten WASM runtime writes C++ INFO/WARNING stderr logs via console.error.
// Downgrade those harmless TFLite/MediaPipe informational lines to console.info while preserving real errors.
let logFilterInstalled = false;
const HARMLESS_MEDIAPIPE_LOG =
  /^(INFO|WARNING):|Created TensorFlow Lite XNNPACK delegate|All log messages before absl::InitializeLog|TensorFlow Lite XNNPACK|gl_context|Feedback manager requires a model/i;

function installMediaPipeLogFilter(): void {
  if (logFilterInstalled || typeof console === 'undefined') return;
  logFilterInstalled = true;
  const originalError = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    const first = args[0];
    if (typeof first === 'string' && HARMLESS_MEDIAPIPE_LOG.test(first)) {
      console.info(...args);
      return;
    }
    originalError(...args);
  };
}

export class MarkLVisionTracker {
  private handLandmarker: HandLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private poseLandmarker: PoseLandmarker | null = null;
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;
  private lastTimestamp = -1;
  private lastVideoTime = -1;
  private cachedFrame: TrackingFrame = { hands: [], face: null, pose: null };

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    if (this.initPromise) return this.initPromise;

    installMediaPipeLogFilter();

    this.initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_ROOT);

      const createWithFallback = async <T>(
        factory: (delegate: 'GPU' | 'CPU') => Promise<T>
      ): Promise<T> => {
        try {
          return await factory('GPU');
        } catch {
          return await factory('CPU');
        }
      };

      const [hands, face, pose] = await Promise.all([
        createWithFallback((delegate) =>
          HandLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: HAND_MODEL, delegate },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.65,
            minHandPresenceConfidence: 0.6,
            minTrackingConfidence: 0.65,
          })
        ),
        createWithFallback((delegate) =>
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: FACE_MODEL, delegate },
            runningMode: 'VIDEO',
            numFaces: 1,
            minFaceDetectionConfidence: 0.55,
            minFacePresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          })
        ),
        createWithFallback((delegate) =>
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: POSE_MODEL, delegate },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.55,
            minPosePresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          })
        ),
      ]);

      this.handLandmarker = hands;
      this.faceLandmarker = face;
      this.poseLandmarker = pose;
      this.isInitialized = true;
    })();

    try {
      await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  detect(
    video: HTMLVideoElement,
    width: number,
    height: number,
    mirror: boolean
  ): TrackingFrame {
    if (
      !this.isInitialized ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return this.cachedFrame;
    }

    if (video.currentTime === this.lastVideoTime) {
      return this.cachedFrame;
    }
    this.lastVideoTime = video.currentTime;

    let timestamp = Math.round(performance.now());
    if (timestamp <= this.lastTimestamp) {
      timestamp = this.lastTimestamp + 1;
    }
    this.lastTimestamp = timestamp;

    const toPoint = (nx: number, ny: number): Point2D => ({
      x: (mirror ? 1 - nx : nx) * width,
      y: ny * height,
    });

    const hands: HandData[] = [];
    if (this.handLandmarker) {
      try {
        const res = this.handLandmarker.detectForVideo(video, timestamp);
        for (const lmList of res.landmarks) {
          const pts = lmList.map((p) => toPoint(p.x, p.y));
          if (pts.length >= 21) {
            hands.push({
              landmarks: pts,
              mode: detectHandGesture(pts, width),
              palmCenter: pts[9],
              indexTip: pts[8],
            });
          }
        }
      } catch {
        // Ignore transient video frame decode errors
      }
    }

    let face: FaceData | null = null;
    if (this.faceLandmarker) {
      try {
        const res = this.faceLandmarker.detectForVideo(video, timestamp);
        const rawFace = res.faceLandmarks?.[0];
        if (rawFace && rawFace.length >= 474) {
          const pts = rawFace.map((p) => toPoint(p.x, p.y));
          const scale = width / 960;
          const mouthDist = Math.hypot(
            pts[13].x - pts[14].x,
            pts[13].y - pts[14].y
          );
          face = {
            landmarks: pts,
            leftIris: pts[468],
            rightIris: pts[473],
            forehead: pts[10],
            mouthOpen: mouthDist > 18 * scale,
            mouthDist,
          };
        }
      } catch {
        // Ignore transient face detection errors
      }
    }

    let pose: PoseData | null = null;
    if (this.poseLandmarker) {
      try {
        const res = this.poseLandmarker.detectForVideo(video, timestamp);
        const rawPose = res.landmarks?.[0];
        if (rawPose && rawPose.length > 12) {
          const leftShoulder = toPoint(rawPose[11].x, rawPose[11].y);
          const rightShoulder = toPoint(rawPose[12].x, rawPose[12].y);
          const shoulderSpan = Math.hypot(
            leftShoulder.x - rightShoulder.x,
            leftShoulder.y - rightShoulder.y
          );
          const cx = (leftShoulder.x + rightShoulder.x) * 0.5;
          const cy =
            (leftShoulder.y + rightShoulder.y) * 0.5 +
            Math.max(36, shoulderSpan * 0.22);

          if (cx > 0 && cx < width && cy > 0 && cy < height) {
            pose = {
              chestCenter: { x: cx, y: cy },
              leftShoulder,
              rightShoulder,
              shoulderSpan,
            };
          }
        }
      } catch {
        // Ignore transient pose detection errors
      }
    }

    this.cachedFrame = { hands, face, pose };
    return this.cachedFrame;
  }

  dispose(): void {
    this.handLandmarker?.close();
    this.faceLandmarker?.close();
    this.poseLandmarker?.close();
    this.handLandmarker = null;
    this.faceLandmarker = null;
    this.poseLandmarker = null;
    this.isInitialized = false;
    this.initPromise = null;
  }
}
