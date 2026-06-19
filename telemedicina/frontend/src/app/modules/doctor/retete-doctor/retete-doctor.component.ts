// ============================================================
// retete-doctor.component.ts
// Salvati in: src/app/modules/doctor/retete-doctor/retete-doctor.component.ts
// ============================================================
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-retete-doctor',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule, DatePipe],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <div class="navbar-brand"><div class="brand-mark">+</div>TeleMedicina</div>
    <div class="navbar-nav">
      <a routerLink="/doctor/agenda" routerLinkActive="active" class="nav-link"><span class="nav-icon">◷</span> Agendă</a>
      <a routerLink="/doctor/consultatii" routerLinkActive="active" class="nav-link"><span class="nav-icon">♥</span> Consultatii</a>
      <a routerLink="/doctor/retete" routerLinkActive="active" class="nav-link"><span class="nav-icon">◉</span> Rețete</a>
      <a routerLink="/doctor/trimiteri" routerLinkActive="active" class="nav-link"><span class="nav-icon">↗</span> Trimiteri</a>
      <a routerLink="/doctor/program" routerLinkActive="active" class="nav-link"><span class="nav-icon">📅</span> Program</a>
    </div>
    <div class="navbar-end"><button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button></div>
  </nav>
  <div class="page-content">
    <div class="page-header">
      <h1>Rețetele emise</h1>
      <p>{{ filtrate().length }} din {{ retete.length }} rețete</p>
    </div>
    <div class="search-bar">
      <input [(ngModel)]="search" placeholder="🔍 Caută după pacient, diagnostic..." class="search-input"/>
    </div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
    <div *ngIf="!isLoading && filtrate().length === 0" class="card empty-state">
      <div class="empty-icon">💊</div><h3>Nicio rețetă</h3>
      <p>Rețetele emise la finalizarea consultațiilor apar aici.</p>
    </div>
    <div class="retete-grid" *ngIf="!isLoading && filtrate().length > 0">
      <div *ngFor="let r of filtrate()" class="reteta-card card">
        <div class="r-header">
          <div class="r-pacient">{{ r.pacientNume }} <span class="muted">· {{ r.varsta }} ani</span></div>
          <div class="r-data">{{ r.emisaLa | date:'d MMM yyyy' }}</div>
        </div>
        <div *ngIf="r.diagnosticAsociat" class="r-diagnostic">{{ r.diagnosticAsociat }}</div>
        <div class="medicamente" *ngIf="r.medicamente && r.medicamente.length > 0">
          <div *ngFor="let m of r.medicamente" class="med-item">
            <strong>{{ m.denumire }}</strong>
            <span *ngIf="m.doza"> · {{ m.doza }}</span>
            <span *ngIf="m.frecventa"> · {{ m.frecventa }}</span>
            <span *ngIf="m.durataZile > 0"> · {{ m.durataZile }}z</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>`,
  styles: [`
    .search-bar{margin-bottom:1.25rem}.retete-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:1rem}
    .reteta-card{padding:1.1rem}.r-header{display:flex;justify-content:space-between;margin-bottom:.5rem}
    .r-pacient{font-weight:700;font-size:.92rem}.r-data{font-size:.78rem;color:var(--muted)}
    .r-diagnostic{font-size:.87rem;color:var(--ink-soft);font-style:italic;margin-bottom:.75rem}
    .medicamente{background:var(--surface);border-radius:8px;padding:.6rem .75rem}
    .med-item{font-size:.85rem;padding:.25rem 0;border-bottom:1px solid var(--fog)}.med-item:last-child{border-bottom:none}
    .muted{color:var(--muted);font-weight:400}.empty-state{text-align:center;padding:3.5rem}
    .empty-icon{font-size:3rem;margin-bottom:1rem}
    .loading-center{display:flex;align-items:center;gap:1rem;padding:3rem;color:var(--muted)}
    .spinner{width:24px;height:24px;border:2px solid var(--fog);border-top-color:var(--teal);border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    .alert{padding:.85rem 1.1rem;border-radius:10px;margin-bottom:1.25rem;font-size:.9rem}
    .alert-error{background:rgba(240,66,99,.08);color:#be123c;border:1px solid rgba(240,66,99,.2)}
    .card{background:var(--white);border-radius:14px;box-shadow:var(--s1);border:1px solid var(--fog)}
  `]
})
export class ReteteDoctoRComponent implements OnInit {
  retete: any[] = []; isLoading = true; errorMsg = ''; search = '';
  constructor(public auth: AuthService, private api: ApiService) {}
  ngOnInit() { this.api.getReteteleDoctor().subscribe({ next: d => { this.retete = d; this.isLoading = false; }, error: e => { this.errorMsg = e.message; this.isLoading = false; } }); }
  filtrate() { const s = this.search.toLowerCase(); return this.retete.filter(r => !s || (r.pacientNume||'').toLowerCase().includes(s) || (r.diagnosticAsociat||'').toLowerCase().includes(s)); }
}
