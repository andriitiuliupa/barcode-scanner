import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { BarcodeScannerComponent } from '../barcode-scanner/barcode-scanner.component';
import { ZxingWasmScannerComponent } from '../zxing-wasm-scanner/zxing-wasm-scanner.component';

@Component({
  selector: 'app-scanner-page',
  imports: [BarcodeScannerComponent, ZxingWasmScannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './scanner-page.html',
  styleUrl: './scanner-page.scss',
})
export class ScannerPage {
  readonly engine = input.required<'html5-qrcode' | 'zxing-wasm'>();
  protected readonly scanValue = signal('');
  protected readonly scannerOpen = signal(true);

  protected onBarcodeScanned(value: string): void {
    this.scanValue.set(value);
    this.scannerOpen.set(false);
  }
}
