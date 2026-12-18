import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ZxingDecoderService } from './zxing-decoder.service';
import { ZxingWasmScannerComponent } from './zxing-wasm-scanner.component';

describe('ZxingWasmScannerComponent', () => {
  let fixture: ComponentFixture<ZxingWasmScannerComponent>;
  let decoder: jasmine.SpyObj<ZxingDecoderService>;
  let camera: jasmine.Spy<MediaDevices['getUserMedia']>;
  let track: jasmine.SpyObj<MediaStreamTrack>;
  let stream: MediaStream;
  let start: () => Promise<void>;
  let video: HTMLVideoElement;

  beforeEach(async () => {
    const afterViewInit = ZxingWasmScannerComponent.prototype.ngAfterViewInit;
    spyOn(ZxingWasmScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    jasmine.clock().install();
    decoder = jasmine.createSpyObj<ZxingDecoderService>('decoder', ['prepare', 'decode']);
    decoder.prepare.and.resolveTo();
    decoder.decode.and.resolveTo(null);
    track = jasmine.createSpyObj<MediaStreamTrack>('track', ['stop']);
    stream = new MediaStream();
    spyOn(stream, 'getTracks').and.returnValue([track]);
    camera = spyOn(navigator.mediaDevices, 'getUserMedia').and.resolveTo(stream);
    spyOn(HTMLMediaElement.prototype, 'play').and.resolveTo();
    spyOn(HTMLMediaElement.prototype, 'pause');
    const context = jasmine.createSpyObj<CanvasRenderingContext2D>('context', ['drawImage', 'getImageData']);
    context.getImageData.and.returnValue(new ImageData(2, 2));
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(context);

    await TestBed.configureTestingModule({
      imports: [ZxingWasmScannerComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ZxingDecoderService, useValue: decoder },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ZxingWasmScannerComponent);
    start = () => afterViewInit.call(fixture.componentInstance);
    fixture.detectChanges();
    video = fixture.nativeElement.querySelector('video');
    Object.defineProperties(video, {
      readyState: { value: HTMLMediaElement.HAVE_CURRENT_DATA },
      videoWidth: { value: 1280 },
      videoHeight: { value: 720 },
    });
  });

  afterEach(() => {
    fixture.destroy();
    jasmine.clock().uninstall();
  });

  it('should initialize the reader and prefer the rear camera at 1280x720', async () => {
    await start();

    expect(decoder.prepare).toHaveBeenCalledTimes(1);
    expect(camera).toHaveBeenCalledWith({
      audio: false,
      video: {
        facingMode: 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
    expect(video.srcObject).toBe(stream);
    expect(fixture.componentInstance.loading()).toBeFalse();
    expect(video.hasAttribute('playsinline')).toBeTrue();
  });

  it('should decode a camera frame, emit once, and stop all camera tracks', async () => {
    const values: string[] = [];
    decoder.decode.and.resolveTo('ZXING-123');
    fixture.componentInstance.barcodeScanned.subscribe((value) => values.push(value));
    await start();
    jasmine.clock().tick(67);
    await Promise.resolve();
    jasmine.clock().tick(1000);

    expect(decoder.decode).toHaveBeenCalledTimes(1);
    expect(decoder.decode).toHaveBeenCalledWith(jasmine.any(ImageData));
    expect(values).toEqual(['ZXING-123']);
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(video.srcObject).toBeNull();
  });

  it('should continue scanning frames that have no barcode', async () => {
    await start();
    jasmine.clock().tick(67);
    await Promise.resolve();
    jasmine.clock().tick(67);
    await Promise.resolve();

    expect(decoder.decode).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.error()).toBeNull();
    expect(track.stop).not.toHaveBeenCalled();
  });

  it('should not overlap frame decoding or emit results after destruction', async () => {
    let finish!: (value: string) => void;
    decoder.decode.and.returnValue(new Promise((resolve) => { finish = resolve; }));
    const scanned = jasmine.createSpy('scanned');
    fixture.componentInstance.barcodeScanned.subscribe(scanned);
    await start();
    jasmine.clock().tick(1000);
    expect(decoder.decode).toHaveBeenCalledTimes(1);

    fixture.destroy();
    finish('TOO-LATE');
    await Promise.resolve();
    jasmine.clock().tick(1000);
    expect(scanned).not.toHaveBeenCalled();
    expect(decoder.decode).toHaveBeenCalledTimes(1);
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('should cancel pending frames and stop the camera on destroy', async () => {
    await start();
    fixture.destroy();
    jasmine.clock().tick(1000);

    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(decoder.decode).not.toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
  });

  it('should stop a camera granted after navigating away', async () => {
    let grantCamera!: (value: MediaStream) => void;
    let requested!: () => void;
    const cameraRequested = new Promise<void>((resolve) => { requested = resolve; });
    camera.and.callFake(() => {
      requested();
      return new Promise((resolve) => { grantCamera = resolve; });
    });
    const startup = start();
    await cameraRequested;
    fixture.destroy();
    grantCamera(stream);
    await startup;

    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(video.srcObject).toBeNull();
  });

  it('should not request a camera if destroyed while loading the WASM reader', async () => {
    let finish!: () => void;
    decoder.prepare.and.returnValue(new Promise((resolve) => { finish = resolve; }));
    const startup = start();
    fixture.destroy();
    finish();
    await startup;

    expect(camera).not.toHaveBeenCalled();
  });

  it('should display initialization failures without requesting the camera', async () => {
    decoder.prepare.and.rejectWith(new Error('WASM could not load'));
    await start();
    fixture.detectChanges();

    expect(camera).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('WASM could not load');
    expect(fixture.componentInstance.loading()).toBeFalse();
  });

  it('should display camera permission failures and keep manual entry available', async () => {
    camera.and.rejectWith(new Error('Permission denied'));
    await start();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Permission denied');
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('manually');
  });

  it('should stop the camera and display decoding failures', async () => {
    decoder.decode.and.rejectWith(new Error('Decoder failed'));
    await start();
    jasmine.clock().tick(67);
    await Promise.resolve();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Decoder failed');
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('should release the camera if video playback fails', async () => {
    (HTMLMediaElement.prototype.play as jasmine.Spy).and.rejectWith(new Error('Playback blocked'));
    await start();

    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.error()).toContain('Playback blocked');
  });
});
