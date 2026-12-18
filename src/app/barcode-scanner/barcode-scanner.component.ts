import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  output,
  signal,
} from '@angular/core';
import type { Html5Qrcode } from 'html5-qrcode';

let scannerSequence = 0;

@Component({
  selector: 'app-barcode-scanner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scanner-wrap">
      <div [id]="scannerId" class="scanner-container" data-testid="barcode-scanner-video"></div>
      @if (error()) {
        <p class="scanner-error" role="alert">{{ error() }}</p>
      }
    </div>
  `,
  styleUrl: './barcode-scanner.component.scss',
})
export class BarcodeScannerComponent implements AfterViewInit, OnDestroy {
  readonly barcodeScanned = output<string>();
  readonly error = signal<string | null>(null);
  readonly scannerId = `dpu-barcode-${++scannerSequence}`;

  private scanner: Html5Qrcode | null = null;
  private destroyed = false;
  private started = false;
  private decoded = false;

  async ngAfterViewInit(): Promise<void> {
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (this.destroyed) return;

      this.scanner = new Html5Qrcode(this.scannerId);
      await this.scanner.start(
        { facingMode: 'environment' },
        {
          fps: 15,
          videoConstraints: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          qrbox: (w: number, h: number) => ({
            width: Math.floor(w * 0.95),
            height: Math.max(96, Math.min(Math.floor(h * 0.35), 200)),
          }),
        },
        (value) => {
          if (!this.destroyed && !this.decoded) {
            this.decoded = true;
            this.barcodeScanned.emit(value);
          }
        },
        // Frames without a readable barcode are expected, not camera errors.
        () => undefined,
      );
      this.started = true;
      if (this.destroyed) await this.stopScanner();
    } catch (error) {
      if (!this.destroyed) {
        const message = error instanceof Error ? error.message : String(error);
        this.error.set(
          `Camera access failed: ${message}. Allow camera access and use HTTPS or localhost. You can also enter the scan value manually.`,
        );
      }
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.started) void this.stopScanner();
  }

  private async stopScanner(): Promise<void> {
    const scanner = this.scanner;
    this.scanner = null;
    if (!scanner) return;

    try {
      await scanner.stop();
      scanner.clear();
    } catch (error) {
      console.error('Failed to stop the barcode scanner', error);
    }
  }
}
