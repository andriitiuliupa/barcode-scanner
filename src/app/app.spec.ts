import { DestroyRef, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding, withHashLocation } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { BarcodeScannerComponent } from './barcode-scanner/barcode-scanner.component';
import { ZxingWasmScannerComponent } from './zxing-wasm-scanner/zxing-wasm-scanner.component';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;

  beforeEach(async () => {
    spyOn(BarcodeScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    spyOn(ZxingWasmScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter(routes, withComponentInputBinding(), withHashLocation()),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(App);
    router = TestBed.inject(Router);
    fixture.detectChanges();
    await router.navigateByUrl('/');
    await fixture.whenStable();
  });

  it('should default to the existing scanner and show two hash navigation links', () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Barcode scanner');
    expect(element.querySelector('app-barcode-scanner')).not.toBeNull();
    expect(element.querySelector('app-zxing-wasm-scanner')).toBeNull();
    const links = element.querySelectorAll('nav a');
    expect(links.length).toBe(2);
    expect(links[0].getAttribute('href')).toBe('#/html5-qrcode');
    expect(links[1].getAttribute('href')).toBe('#/zxing-wasm');
    expect(links[0].getAttribute('aria-current')).toBe('page');
  });

  it('should switch scanners using the links and destroy the previous camera component', async () => {
    const existing = fixture.debugElement.query(By.directive(BarcodeScannerComponent));
    const destroyExisting = jasmine.createSpy('destroyExisting');
    existing.injector.get(DestroyRef).onDestroy(destroyExisting);
    const element = fixture.nativeElement as HTMLElement;
    element.querySelectorAll<HTMLAnchorElement>('nav a')[1].click();
    await fixture.whenStable();

    expect(router.url).toBe('/zxing-wasm');
    expect(element.querySelector('app-zxing-wasm-scanner')).not.toBeNull();
    expect(element.querySelector('app-barcode-scanner')).toBeNull();
    expect(destroyExisting).toHaveBeenCalledTimes(1);
    expect(element.querySelectorAll('nav a')[1].getAttribute('aria-current')).toBe('page');
    const wasm = fixture.debugElement.query(By.directive(ZxingWasmScannerComponent));
    const destroyWasm = jasmine.createSpy('destroyWasm');
    wasm.injector.get(DestroyRef).onDestroy(destroyWasm);
    const input = element.querySelector('input')!;
    input.value = 'WASM-VALUE';
    input.dispatchEvent(new Event('input'));

    element.querySelectorAll<HTMLAnchorElement>('nav a')[0].click();
    await fixture.whenStable();
    expect(router.url).toBe('/html5-qrcode');
    expect(element.querySelector('app-barcode-scanner')).not.toBeNull();
    expect(element.querySelector('app-zxing-wasm-scanner')).toBeNull();
    expect(destroyWasm).toHaveBeenCalledTimes(1);
    expect(element.querySelector('input')?.value).toBe('');
  });

  it('should open the WASM scanner directly from its route', async () => {
    await router.navigateByUrl('/zxing-wasm');
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h2')?.textContent).toContain('zxing-wasm');
    expect(element.querySelectorAll('input').length).toBe(1);
    expect(element.querySelector('app-zxing-wasm-scanner')).not.toBeNull();
  });
});
