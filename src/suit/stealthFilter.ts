// Real-time Sobel edge-detection renderer replicating the original OpenCV Canny Stealth Vision
export class StealthEdgeRenderer {
  private bufferCanvas: HTMLCanvasElement;
  private bufferCtx: CanvasRenderingContext2D;
  private edgeWidth = 320;
  private edgeHeight = 180;
  private gray: Uint8Array;

  constructor() {
    this.bufferCanvas = document.createElement('canvas');
    this.bufferCanvas.width = this.edgeWidth;
    this.bufferCanvas.height = this.edgeHeight;
    const ctx = this.bufferCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('Unable to create offscreen 2D context for stealth edge vision');
    }
    this.bufferCtx = ctx;
    this.gray = new Uint8Array(this.edgeWidth * this.edgeHeight);
  }

  renderVideoToStealth(
    source: HTMLVideoElement | HTMLCanvasElement,
    targetCtx: CanvasRenderingContext2D,
    targetWidth: number,
    targetHeight: number,
    mirror: boolean
  ): void {
    const w = this.edgeWidth;
    const h = this.edgeHeight;
    const bCtx = this.bufferCtx;

    bCtx.save();
    if (mirror) {
      bCtx.translate(w, 0);
      bCtx.scale(-1, 1);
    }
    bCtx.drawImage(source, 0, 0, w, h);
    bCtx.restore();

    const imgData = bCtx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const gray = this.gray;

    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      gray[p] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    }

    // Fast Sobel gradient magnitude tinted to Night-Ops violet/magenta
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const gx =
          -gray[idx - w - 1] +
          gray[idx - w + 1] -
          (gray[idx - 1] << 1) +
          (gray[idx + 1] << 1) -
          gray[idx + w - 1] +
          gray[idx + w + 1];

        const gy =
          -gray[idx - w - 1] -
          (gray[idx - w] << 1) -
          gray[idx - w + 1] +
          gray[idx + w - 1] +
          (gray[idx + w] << 1) +
          gray[idx + w + 1];

        const mag = Math.abs(gx) + Math.abs(gy);
        const edge = mag > 75 ? Math.min(255, mag) : 0;

        const outIdx = idx << 2;
        data[outIdx] = Math.min(255, Math.round(edge * 1.15) + 20); // R
        data[outIdx + 1] = Math.min(255, Math.round(edge * 0.2) + 8); // G
        data[outIdx + 2] = Math.min(255, Math.round(edge * 1.55) + 42); // B
        data[outIdx + 3] = 255;
      }
    }

    bCtx.putImageData(imgData, 0, 0);

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = true;
    targetCtx.drawImage(this.bufferCanvas, 0, 0, targetWidth, targetHeight);
    targetCtx.restore();
  }
}
