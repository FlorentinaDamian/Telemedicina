// Salvati in: src/app/modules/pacient/plati/plati.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PacientNavbarComponent } from '../shared/pacient-navbar.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-plati',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, DatePipe, PacientNavbarComponent],
  template: `
<div class="page-wrap">
  <app-pacient-navbar></app-pacient-navbar>
  <div class="page-content">
    <div class="page-header">
      <h1>Istoricul plăților</h1>
      <p>Toate tranzacțiile pentru abonamentele tale</p>
    </div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se încarcă plățile...</span></div>
    <div *ngIf="!isLoading && plati.length === 0" class="card empty-state">
      <div class="empty-icon">💳</div>
      <h3>Nicio plată înregistrată</h3>
      <p>Tranzacțiile pentru abonamentele achiziționate vor apărea aici.</p>
    </div>
    <div *ngIf="!isLoading && plati.length > 0">
      <div class="kpi-row" style="margin-bottom:1.5rem">
        <div class="kpi-card"><div class="kpi-val">{{ totalReusit() | number:'1.2-2' }} RON</div><div class="kpi-label">Total plătit</div></div>
        <div class="kpi-card"><div class="kpi-val">{{ platiResite() }}</div><div class="kpi-label">Plăți reușite</div></div>
      </div>
      <div class="card" style="padding:0;overflow:hidden">
        <table class="data-table">
          <thead><tr><th>Data</th><th>Abonament</th><th>Perioadă</th><th>Sumă</th><th>Metodă</th><th>Stare</th></tr></thead>
          <tbody>
            <tr *ngFor="let p of plati" [class.row-esuat]="p.stare === 'ESUAT'">
              <td>{{ p.dataPlatii | date:'d MMM yyyy' }}</td>
              <td><span class="badge badge-blue">{{ p.abonamentTip }}</span></td>
              <td class="muted">{{ p.abonamentStart | date:'d MMM' }} – {{ p.abonamentExpirare | date:'d MMM yyyy' }}</td>
              <td><strong>{{ p.suma | number:'1.2-2' }} RON</strong></td>
              <td class="muted">{{ p.metoda || '—' }}</td>
              <td><span class="badge" [class.badge-green]="p.stare==='REUSIT'" [class.badge-red]="p.stare==='ESUAT'" [class.badge-amber]="p.stare==='RAMBURS'">{{ p.stare }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>`,
  styles: [`
    .kpi-row { display:flex; gap:1rem; }
    .kpi-card { background:var(--white); border:1px solid var(--fog); border-radius:14px; padding:1.1rem 1.5rem; box-shadow:var(--s1); }
    .kpi-val { font-size:1.7rem; font-weight:800; color:var(--ink); }
    .kpi-label { font-size:.78rem; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-top:.2rem; }
    .data-table { width:100%; border-collapse:collapse; }
    .data-table th { background:var(--surface); padding:.7rem 1rem; text-align:left; font-size:.75rem; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; border-bottom:1px solid var(--fog); }
    .data-table td { padding:.8rem 1rem; border-bottom:1px solid var(--fog); font-size:.88rem; vertical-align:middle; }
    .data-table tr:last-child td { border-bottom:none; }
    .data-table tr:hover td { background:var(--surface); }
    .row-esuat td { opacity:.6; }
    .muted { color:var(--muted); font-size:.82rem; }
    .badge-blue { background:rgba(59,130,246,.1); color:#1d4ed8; }
    .badge-amber { background:rgba(245,158,11,.15); color:#b45309; }
    .badge-red { background:rgba(240,66,99,.1); color:#be123c; }
    .empty-state { text-align:center; padding:3.5rem; }
    .empty-icon { font-size:3rem; margin-bottom:1rem; }
    .loading-center { display:flex; align-items:center; gap:1rem; padding:3rem; color:var(--muted); }
    .spinner { width:24px; height:24px; border:2px solid var(--fog); border-top-color:var(--teal); border-radius:50%; animation:spin .8s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .alert { padding:.85rem 1.1rem; border-radius:10px; margin-bottom:1.25rem; font-size:.9rem; }
    .alert-error { background:rgba(240,66,99,.08); color:#be123c; border:1px solid rgba(240,66,99,.2); }
    .card { background:var(--white); border-radius:14px; box-shadow:var(--s1); border:1px solid var(--fog); }
    .page-header { margin-bottom:1.75rem; }
    .page-header h1 { font-size:1.7rem; font-weight:800; }
    .page-header p { color:var(--muted); margin-top:.25rem; font-size:.9rem; }
  `]
})
export class PlatiComponent implements OnInit {
  plati: any[] = []; isLoading = true; errorMsg = '';
  constructor(public auth: AuthService, private api: ApiService) {}
  ngOnInit() { this.api.getPlatiPacient().subscribe({ next: d => { this.plati = d; this.isLoading = false; }, error: e => { this.errorMsg = e.message; this.isLoading = false; } }); }
  totalReusit() { return this.plati.filter(p => p.stare === 'REUSIT').reduce((s, p) => s + Number(p.suma || 0), 0); }
  platiResite() { return this.plati.filter(p => p.stare === 'REUSIT').length; }
}