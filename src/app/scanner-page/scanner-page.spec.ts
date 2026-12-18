import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BarcodeScannerComponent } from '../barcode-scanner/barcode-scanner.component';
import { ZxingWasmScannerComponent } from '../zxing-wasm-scanner/zxing-wasm-scanner.component';
import { ScannerPage } from './scanner-page';

for (const engine of ['html5-qrcode', 'zxing-wasm'] as const) {
  describe(`ScannerPage (${engine})`, () => {
    let fixture: ComponentFixture<ScannerPage>;
    let element: HTMLElement;

    beforeEach(async () => {
      spyOn(BarcodeScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
      spyOn(ZxingWasmScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
      await TestBed.configureTestingModule({
        imports: [ScannerPage],
        providers: [provideZonelessChangeDetection()],
      }).compileComponents();
      fixture = TestBed.createComponent(ScannerPage);
      fixture.componentRef.setInput('engine', engine);
      fixture.detectChanges();
      element = fixture.nativeElement;
    });

    it('should render a single editable scan value and the selected scanner', () => {
      expect(element.querySelectorAll('input').length).toBe(1);
      expect(element.querySelector('label')?.textContent).toBe('Scan value');
      expect(element.querySelector('h2')?.textContent).toContain(engine);
      expect(element.querySelector('#barcode-scanner')?.tagName).toBe(
        engine === 'html5-qrcode' ? 'APP-BARCODE-SCANNER' : 'APP-ZXING-WASM-SCANNER',
      );
    });

    it('should fill the textbox and close the camera after a scan', () => {
      const scanner = engine === 'html5-qrcode'
        ? fixture.debugElement.query(By.directive(BarcodeScannerComponent)).componentInstance as BarcodeScannerComponent
        : fixture.debugElement.query(By.directive(ZxingWasmScannerComponent)).componentInstance as ZxingWasmScannerComponent;
      scanner.barcodeScanned.emit('ABC-123');
      fixture.detectChanges();

      expect(element.querySelector('input')?.value).toBe('ABC-123');
      expect(element.querySelector('#barcode-scanner')).toBeNull();
      expect(element.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
    });

    it('should retain manual edits when closing and reopening the scanner', () => {
      const input = element.querySelector('input')!;
      const toggle = element.querySelector('button')!;
      input.value = 'MANUAL-456';
      input.dispatchEvent(new Event('input'));
      toggle.click();
      fixture.detectChanges();
      expect(element.querySelector('#barcode-scanner')).toBeNull();

      toggle.click();
      fixture.detectChanges();
      expect(element.querySelector('#barcode-scanner')).not.toBeNull();
      expect(input.value).toBe('MANUAL-456');
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
    });
  });
}
