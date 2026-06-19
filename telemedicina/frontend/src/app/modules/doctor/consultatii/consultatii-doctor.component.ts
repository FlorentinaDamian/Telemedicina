import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-consultatii-doctor',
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
    <div class="navbar-end">
      <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">
    <div class="page-header">
      <h1>Consultatii finalizate</h1>
      <p>{{ filtrate().length }} din {{ consultatii.length }} înregistrări</p>
    </div>

    <div class="search-bar">
      <input [(ngModel)]="search" placeholder="🔍 Caută după pacient, diagnostic..." class="search-input"/>
      <select [(ngModel)]="filtruDecizie" class="select-filter">
        <option value="">Toate deciziile</option>
        <option value="RETETA">Rețetă</option>
        <option value="RECOMANDARI">Recomandări</option>
        <option value="TRIMITERE">Trimitere</option>
        <option value="SPITAL">Spital</option>
      </select>
    </div>

    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>

    <div *ngIf="!isLoading && filtrate().length === 0" class="card empty-state">
      <div class="empty-icon">♥</div>
      <h3>Nicio consultație găsită</h3>
      <p>Consultațiile finalizate apar aici după ce le completați în agendă.</p>
    </div>

    <div class="consultatii-list" *ngIf="!isLoading && filtrate().length > 0">
      <div *ngFor="let c of filtrate()" class="consultatie-card card"
           [class.selected]="selected?.consultatieId === c.consultatieId"
           (click)="selecteaza(c)">
        <div class="c-header">
          <div>
            <div class="c-pacient">{{ c.pacientNume }}</div>
            <div class="c-meta">{{ c.varsta }} ani · {{ c.simptom1 }}</div>
          </div>
          <div class="c-right">
            <span class="badge" [ngClass]="decizieClass(c.decizie)">{{ c.decizie || 'RECOMANDARI' }}</span>
            <div class="c-data">{{ c.inceputLa | date:'d MMM yyyy' }}</div>
          </div>
        </div>
        <div *ngIf="c.diagnosticConfirmat" class="c-diagnostic">{{ c.diagnosticConfirmat }}</div>

        <!-- Detaliu expandat -->
        <div *ngIf="selected?.consultatieId === c.consultatieId && detaliu" class="c-detaliu">
          <div class="detaliu-section" *ngIf="detaliu.observatiiDoctor">
            <div class="detaliu-label">Observații doctor</div>
            <div class="detaliu-text">{{ detaliu.observatiiDoctor }}</div>
          </div>
          <div class="detaliu-section" *ngIf="detaliu.reteta">
            <div class="detaliu-label">Rețetă</div>
            <div *ngFor="let m of detaliu.reteta.medicamente" class="med-row">
              <strong>{{ m.DENUMIRE || m.denumire }}</strong>
              <span *ngIf="m.DOZA || m.doza"> · {{ m.DOZA || m.doza }}</span>
              <span *ngIf="m.FRECVENTA || m.frecventa"> · {{ m.FRECVENTA || m.frecventa }}</span>
            </div>
          </div>
          <div class="detaliu-section" *ngIf="detaliu.trimitere">
            <div class="detaliu-label">Trimitere</div>
            <div>{{ detaliu.trimitere.TIP || detaliu.trimitere.tip }} → {{ detaliu.trimitere.DESTINATIE || detaliu.trimitere.destinatie }}</div>
            <div class="detaliu-text" *ngIf="detaliu.trimitere.MOTIV || detaliu.trimitere.motiv">
              {{ detaliu.trimitere.MOTIV || detaliu.trimitere.motiv }}
            </div>
          </div>
          <div *ngIf="loadingDetaliu" class="loading-inline"><div class="spinner-sm"></div> Se încarcă detaliile...</div>
        </div>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .search-bar { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
    .search-input { flex: 1; }
    .select-filter { width: 200px; flex-shrink: 0; }
    .consultatii-list { display: flex; flex-direction: column; gap: .75rem; }
    .consultatie-card { padding: 1.1rem 1.25rem; cursor: pointer; transition: box-shadow .2s, border-color .2s; border-left: 3px solid transparent; }
    .consultatie-card:hover { box-shadow: var(--s2); border-left-color: var(--teal); }
    .selected { border-left-color: var(--teal) !important; box-shadow: var(--s2); }
    .c-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: .5rem; }
    .c-pacient { font-weight: 700; font-size: .95rem; }
    .c-meta { font-size: .82rem; color: var(--muted); margin-top: .15rem; }
    .c-right { display: flex; flex-direction: column; align-items: flex-end; gap: .3rem; }
    .c-data { font-size: .78rem; color: var(--muted); }
    .c-diagnostic { font-size: .87rem; color: var(--ink-soft); font-style: italic; }
    .c-detaliu { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--fog); }
    .detaliu-section { margin-bottom: .75rem; }
    .detaliu-label { font-size: .78rem; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .4px; margin-bottom: .3rem; }
    .detaliu-text { font-size: .87rem; color: var(--ink-soft); line-height: 1.5; }
    .med-row { font-size: .87rem; padding: .2rem 0; }
    .loading-inline { font-size: .82rem; color: var(--muted); display: flex; align-items: center; gap: .5rem; }
    .spinner-sm { width: 16px; height: 16px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    .badge-reteta { background: rgba(16,201,126,.1); color: #065f46; }
    .badge-trimitere { background: rgba(59,130,246,.1); color: #1d4ed8; }
    .badge-spital { background: rgba(240,66,99,.1); color: #be123c; }
    .badge-recomandari { background: var(--fog); color: var(--ink-soft); }
    .empty-state { text-align: center; padding: 3.5rem; }
    .empty-icon { font-size: 3rem; margin-bottom: 1rem; }
    .loading-center { display: flex; align-items: center; gap: 1rem; padding: 3rem; color: var(--muted); }
    .spinner { width: 24px; height: 24px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alert { padding: .85rem 1.1rem; border-radius: 10px; margin-bottom: 1.25rem; font-size: .9rem; }
    .alert-error { background: rgba(240,66,99,.08); color: #be123c; border: 1px solid rgba(240,66,99,.2); }
    .card { background: var(--white); border-radius: 14px; box-shadow: var(--s1); border: 1px solid var(--fog); }
  `]
})
export class ConsultatiiDoctorComponent implements OnInit {
  consultatii: any[] = [];
  isLoading = true;
  errorMsg = '';
  search = '';
  filtruDecizie = '';
  selected: any = null;
  detaliu: any = null;
  loadingDetaliu = false;

  constructor(public auth: AuthService, private api: ApiService) {}

  ngOnInit() {
    this.api.getConsultatiiDoctor().subscribe({
      next: data => { this.consultatii = data; this.isLoading = false; },
      error: err => { this.errorMsg = err.message; this.isLoading = false; }
    });
  }

  filtrate(): any[] {
    return this.consultatii.filter(c => {
      const s = this.search.toLowerCase();
      const matchSearch = !s ||
        (c.pacientNume || '').toLowerCase().includes(s) ||
        (c.diagnosticConfirmat || '').toLowerCase().includes(s) ||
        (c.simptom1 || '').toLowerCase().includes(s);
      const matchDecizie = !this.filtruDecizie || c.decizie === this.filtruDecizie;
      return matchSearch && matchDecizie;
    });
  }

  selecteaza(c: any) {
    if (this.selected?.consultatieId === c.consultatieId) {
      this.selected = null;
      this.detaliu = null;
      return;
    }
    this.selected = c;
    this.detaliu = null;
    this.loadingDetaliu = true;
    this.api.getDetaliiConsultatieDoctor(c.consultatieId).subscribe({
      next: data => { this.detaliu = data; this.loadingDetaliu = false; },
      error: () => { this.loadingDetaliu = false; }
    });
  }

  decizieClass(d: string): string {
    const map: Record<string, string> = {
      RETETA: 'badge-reteta', TRIMITERE: 'badge-trimitere',
      SPITAL: 'badge-spital', RECOMANDARI: 'badge-recomandari'
    };
    return map[d] || 'badge-recomandari';
  }
}
