import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { App } from './app';
import { BarcodeScannerComponent } from './barcode-scanner/barcode-scanner.component';

describe('App', () => {
  beforeEach(async () => {
    spyOn(BarcodeScannerComponent.prototype, 'ngAfterViewInit').and.resolveTo();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should show only the scanner page and an editable scan value', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toBe('Barcode scanner');
    expect(compiled.querySelectorAll('input').length).toBe(1);
    expect(compiled.querySelector('label')?.textContent).toBe('Scan value');
    expect(compiled.querySelector('app-barcode-scanner')).not.toBeNull();
  });

  it('should fill the textbox and close the camera after a scan', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const scanner = fixture.debugElement.query(By.directive(BarcodeScannerComponent))
      .componentInstance as BarcodeScannerComponent;

    scanner.barcodeScanned.emit('ABC-123');
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('input')?.value).toBe('ABC-123');
    expect(element.querySelector('app-barcode-scanner')).toBeNull();
    expect(element.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
  });

  it('should retain manual edits when closing and reopening the scanner', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector('input')!;
    const toggle = element.querySelector('button')!;
    input.value = 'MANUAL-456';
    input.dispatchEvent(new Event('input'));

    toggle.click();
    fixture.detectChanges();
    expect(element.querySelector('app-barcode-scanner')).toBeNull();
    toggle.click();
    fixture.detectChanges();

    expect(element.querySelector('app-barcode-scanner')).not.toBeNull();
    expect(input.value).toBe('MANUAL-456');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
  });
});
