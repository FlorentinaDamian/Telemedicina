// Salvati in: src/app/modules/pacient/trimiteri/trimiteri.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PacientNavbarComponent } from '../shared/pacient-navbar.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-trimiteri',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, DatePipe, PacientNavbarComponent],
  template: `
<div class="page-wrap">
  <app-pacient-navbar></app-pacient-navbar>
  <div class="page-content">
    <div class="page-header">
      <h1>Trimiterile mele</h1>
      <p>Trimiteri către specialiști, investigații și spital</p>
    </div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se încarcă trimiterile...</span></div>
    <div *ngIf="!isLoading && trimiteri.length === 0" class="card empty-state">
      <div class="empty-icon">📋</div>
      <h3>Nicio trimitere</h3>
      <p>Trimiterile emise de doctori în urma consultațiilor vor apărea aici.</p>
    </div>
    <div class="trimiteri-list" *ngIf="!isLoading && trimiteri.length > 0">
      <div *ngFor="let t of trimiteri" class="trimitere-card card">
        <div class="trimitere-header">
          <div class="trimitere-badges">
            <span class="badge tip-badge" [ngClass]="tipClass(t.tip)">{{ tipLabel(t.tip) }}</span>
            <span class="badge urgenta-badge" [ngClass]="urgentaClass(t.urgenta)">{{ urgentaLabel(t.urgenta) }}</span>
          </div>
          <div class="trimitere-data">{{ t.emisaLa | date:'d MMM yyyy' }}</div>
        </div>
        <div class="trimitere-destinatie" *ngIf="t.destinatie">
          <span class="label">Destinație:</span> <strong>{{ t.destinatie }}</strong>
        </div>
        <div class="trimitere-motiv" *ngIf="t.motiv">
          <span class="label">Motiv:</span> {{ t.motiv }}
        </div>
        <div class="trimitere-doctor">
          <span class="label">Emis de:</span>
          <strong>{{ t.doctorNume }}</strong>
          <span *ngIf="t.specialitate" class="muted"> · {{ t.specialitate }}</span>
        </div>
      </div>
    </div>
  </div>
</div>`,
  styles: [`
    .trimiteri-list { display:flex; flex-direction:column; gap:1rem; }
    .trimitere-card { padding:1.25rem; border-left:3px solid var(--fog); transition:border-left-color .2s; }
    .trimitere-card:hover { border-left-color:var(--teal); }
    .trimitere-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:.75rem; }
    .trimitere-badges { display:flex; gap:.4rem; flex-wrap:wrap; }
    .trimitere-data { font-size:.8rem; color:var(--muted); }
    .trimitere-destinatie { font-size:.92rem; margin-bottom:.4rem; }
    .trimitere-motiv { font-size:.87rem; color:var(--ink-soft); margin-bottom:.5rem; line-height:1.5; }
    .trimitere-doctor { font-size:.85rem; margin-top:.75rem; padding-top:.75rem; border-top:1px solid var(--fog); }
    .label { color:var(--muted); font-size:.8rem; }
    .muted { color:var(--muted); }
    .tip-spital { background:rgba(240,66,99,.1); color:#be123c; }
    .tip-specialist { background:rgba(59,130,246,.1); color:#1d4ed8; }
    .tip-investigatie { background:rgba(245,158,11,.1); color:#b45309; }
    .urgenta-normal { background:var(--fog); color:var(--ink-soft); }
    .urgenta-urgent { background:rgba(245,158,11,.15); color:#b45309; }
    .urgenta-max { background:rgba(240,66,99,.15); color:#be123c; }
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
export class TrimiteriComponent implements OnInit {
  trimiteri: any[] = []; isLoading = true; errorMsg = '';
  constructor(public auth: AuthService, private api: ApiService) {}
  ngOnInit() { this.api.getTrimiteriPacient().subscribe({ next: d => { this.trimiteri = d; this.isLoading = false; }, error: e => { this.errorMsg = e.message; this.isLoading = false; } }); }
  tipLabel(tip: string): string {
    const m: Record<string, string> = {SPITAL:'Spital',SPECIALIST:'Specialist',INVESTIGATIE:'Investigație'};
    return m[tip] || tip || 'N/A';
  }
  tipClass(tip: string): string {
    const m: Record<string, string> = {SPITAL:'tip-spital',SPECIALIST:'tip-specialist',INVESTIGATIE:'tip-investigatie'};
    return m[tip] || '';
  }
  urgentaLabel(u: string): string {
    const m: Record<string, string> = {NORMAL:'Normal',URGENT:'Urgent',URGENTA_MAXIMA:'Urgență maximă'};
    return m[u] || u;
  }
  urgentaClass(u: string): string {
    const m: Record<string, string> = {NORMAL:'urgenta-normal',URGENT:'urgenta-urgent',URGENTA_MAXIMA:'urgenta-max'};
    return m[u] || '';
  }
}