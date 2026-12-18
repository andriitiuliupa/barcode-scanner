import { DOCUMENT } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ZxingDecoderService } from './zxing-decoder.service';

@Component({
  selector: 'app-zxing-wasm-scanner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scanner-wrap">
      <div class="scanner-container">
        <video #video muted playsinline aria-label="Camera preview" data-testid="zxing-scanner-video"></video>
      </div>
      @if (loading()) {
        <p class="scanner-status" role="status">Starting camera and barcode reader...</p>
      }
      @if (error()) {
        <p class="scanner-error" role="alert">{{ error() }}</p>
      }
    </div>
  `,
  styleUrls: [
    '../barcode-scanner/barcode-scanner.component.scss',
    './zxing-wasm-scanner.component.scss',
  ],
})
export class ZxingWasmScannerComponent implements AfterViewInit, OnDestroy {
  readonly barcodeScanned = output<string>();
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly decoder = inject(ZxingDecoderService);
  private readonly canvas = inject(DOCUMENT).createElement('canvas');
  private context: CanvasRenderingContext2D | null = null;
  private stream: MediaStream | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private destroyed = false;

  async ngAfterViewInit(): Promise<void> {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access requires HTTPS or localhost and a supported browser');
      }
      await this.decoder.prepare();
      if (this.destroyed) return;

      this.context = this.canvas.getContext('2d', { willReadFrequently: true });
      if (!this.context) throw new Error('Unable to capture camera frames');

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      if (this.destroyed) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      const video = this.video().nativeElement;
      video.srcObject = stream;
      await video.play();
      if (this.destroyed) return;

      this.loading.set(false);
      this.scheduleFrame();
    } catch (error) {
      if (!this.destroyed) this.fail(error);
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.stopCamera();
  }

  private scheduleFrame(): void {
    this.timer = setTimeout(() => void this.scanFrame(), 1000 / 15);
  }

  private async scanFrame(): Promise<void> {
    if (this.destroyed || !this.stream || !this.context) return;
    const video = this.video().nativeElement;
    try {
      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight) {
        this.canvas.width = video.videoWidth;
        this.canvas.height = video.videoHeight;
        this.context.drawImage(video, 0, 0);
        const value = await this.decoder.decode(
          this.context.getImageData(0, 0, this.canvas.width, this.canvas.height),
        );
        if (this.destroyed) return;
        if (value !== null) {
          this.stopCamera();
          this.barcodeScanned.emit(value);
          return;
        }
      }
      this.scheduleFrame();
    } catch (error) {
      if (!this.destroyed) this.fail(error);
    }
  }

  private fail(error: unknown): void {
    this.stopCamera();
    this.loading.set(false);
    const message = error instanceof Error ? error.message : String(error);
    this.error.set(
      `Scanner failed: ${message}. Allow camera access and use HTTPS or localhost. You can also enter the scan value manually.`,
    );
  }

  private stopCamera(): void {
    clearTimeout(this.timer);
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    // The view query is only available after the preview has been created.
    if (this.context) {
      const video = this.video().nativeElement;
      video.pause();
      video.srcObject = null;
    }
  }
}
