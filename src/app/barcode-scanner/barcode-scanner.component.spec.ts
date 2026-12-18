import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Html5Qrcode } from 'html5-qrcode';
import { BarcodeScannerComponent } from './barcode-scanner.component';

describe('BarcodeScannerComponent', () => {
  let fixture: ComponentFixture<BarcodeScannerComponent>;
  let start: () => Promise<void>;
  let startSpy: jasmine.Spy<Html5Qrcode['start']>;
  let stopSpy: jasmine.Spy<Html5Qrcode['stop']>;
  let clearSpy: jasmine.Spy<Html5Qrcode['clear']>;

  beforeEach(async () => {
    const afterViewInit = BarcodeScannerComponent.prototype.ngAfterViewInit;
    spyOn(BarcodeScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    startSpy = spyOn(Html5Qrcode.prototype, 'start').and.resolveTo(null);
    stopSpy = spyOn(Html5Qrcode.prototype, 'stop').and.resolveTo();
    clearSpy = spyOn(Html5Qrcode.prototype, 'clear');

    await TestBed.configureTestingModule({
      imports: [BarcodeScannerComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(BarcodeScannerComponent);
    start = () => afterViewInit.call(fixture.componentInstance);
    fixture.detectChanges();
  });

  it('should prefer the rear camera and preserve the original scan configuration', async () => {
    await start();

    expect(startSpy).toHaveBeenCalledWith(
      { facingMode: 'environment' },
      jasmine.objectContaining({
        fps: 15,
        videoConstraints: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        qrbox: jasmine.any(Function),
      }),
      jasmine.any(Function),
      jasmine.any(Function),
    );
    expect(fixture.nativeElement.querySelector('[data-testid="barcode-scanner-video"]')).not.toBeNull();
  });

  it('should emit only the first decoded value', async () => {
    const values: string[] = [];
    fixture.componentInstance.barcodeScanned.subscribe((value) => values.push(value));
    await start();
    const decode = startSpy.calls.mostRecent().args[2]!;

    decode('ABC123', { decodedText: 'ABC123', result: { text: 'ABC123' } });
    decode('ABC123', { decodedText: 'ABC123', result: { text: 'ABC123' } });

    expect(values).toEqual(['ABC123']);
  });

  it('should display camera permission errors without blocking manual entry', async () => {
    startSpy.and.rejectWith(new Error('Permission denied'));
    await start();
    fixture.detectChanges();

    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Permission denied');
    expect(alert.textContent).toContain('manually');
    fixture.destroy();
    expect(stopSpy).not.toHaveBeenCalled();
  });

  it('should preserve string errors returned by the camera library', async () => {
    startSpy.and.rejectWith('No camera found');
    await start();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('No camera found');
  });

  it('should release the camera on destroy', async () => {
    await start();
    fixture.destroy();
    await Promise.resolve();

    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('should release a camera that starts after the component is destroyed', async () => {
    let finishStart!: (value: null) => void;
    const pendingStart = new Promise<null>((resolve) => {
      finishStart = resolve;
    });
    let notifyStarted!: () => void;
    const starting = new Promise<void>((resolve) => {
      notifyStarted = resolve;
    });
    startSpy.and.callFake(() => {
      notifyStarted();
      return pendingStart;
    });

    const startup = start();
    await starting;
    fixture.destroy();
    finishStart(null);
    await startup;

    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('should not open a camera if destroyed before the decoder loads', async () => {
    const startup = start();
    fixture.destroy();
    await startup;

    expect(startSpy).not.toHaveBeenCalled();
  });

  it('should report camera cleanup failures', async () => {
    const error = new Error('Unable to stop camera');
    const log = spyOn(console, 'error');
    stopSpy.and.rejectWith(error);
    await start();
    fixture.destroy();
    await Promise.resolve();

    expect(log).toHaveBeenCalledWith('Failed to stop the barcode scanner', error);
  });
});
