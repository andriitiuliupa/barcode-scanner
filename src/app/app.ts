import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BarcodeScannerComponent } from './barcode-scanner/barcode-scanner.component';

@Component({
  selector: 'app-root',
  imports: [BarcodeScannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly scanValue = signal('');
  protected readonly scannerOpen = signal(true);

  protected onBarcodeScanned(value: string): void {
    this.scanValue.set(value);
    this.scannerOpen.set(false);
  }
}
