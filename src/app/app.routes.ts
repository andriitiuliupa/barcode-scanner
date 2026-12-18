import { Routes } from '@angular/router';
import { ScannerPage } from './scanner-page/scanner-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'html5-qrcode' },
  { path: 'html5-qrcode', component: ScannerPage, data: { engine: 'html5-qrcode' } },
  { path: 'zxing-wasm', component: ScannerPage, data: { engine: 'zxing-wasm' } },
  { path: '**', redirectTo: 'html5-qrcode' },
];
