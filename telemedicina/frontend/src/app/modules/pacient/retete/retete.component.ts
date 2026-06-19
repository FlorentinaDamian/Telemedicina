// Salvati in: src/app/modules/pacient/retete/retete.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PacientNavbarComponent } from '../shared/pacient-navbar.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-retete',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, DatePipe, PacientNavbarComponent],
  template: `
<div class="page-wrap">
  <app-pacient-navbar></app-pacient-navbar>

  <div class="page-content">
    <div class="page-header">
      <h1>Rețetele mele</h1>
      <p>{{ retete.length }} {{ retete.length === 1 ? 'rețetă' : 'rețete' }} în total</p>
    </div>

    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

    <div *ngIf="isLoading" class="loading-center">
      <div class="spinner"></div><span>Se încarcă rețetele...</span>
    </div>

    <div *ngIf="!isLoading && retete.length === 0" class="card empty-state">
      <div class="empty-icon">💊</div>
      <h3>Nicio rețetă</h3>
      <p>Rețetele emise în urma consultațiilor vor apărea aici.</p>
    </div>

    <div class="retete-grid" *ngIf="!isLoading && retete.length > 0">
      <div *ngFor="let r of retete" class="reteta-card card"
           [class.reteta-auto]="r.autoGenerata == 1"
           [class.reteta-expirata]="r.stare === 'EXPIRATA'">

        <div class="reteta-header">
          <div class="reteta-meta">
            <span class="badge" [class.badge-green]="r.stare === 'ACTIVA'" [class.badge-gray]="r.stare !== 'ACTIVA'">
              {{ r.stare }}
            </span>
            <span *ngIf="r.autoGenerata == 1" class="badge badge-amber">Auto-generată</span>
          </div>
          <div class="reteta-data">{{ r.emisaLa | date:'d MMM yyyy, HH:mm' }}</div>
        </div>

        <div class="reteta-diagnostic" *ngIf="r.diagnosticAsociat">
          <span class="label">Diagnostic:</span> {{ r.diagnosticAsociat }}
        </div>

        <!-- Emis de: ascuns pentru auto, "sistem automat" pentru cele fara doctor -->
        <div class="reteta-doctor" *ngIf="r.doctorNume && r.doctorNume !== 'Auto'">
          <span class="label">Emis de:</span>
          <strong>{{ r.doctorNume }}</strong>
          <span *ngIf="r.specialitate" class="muted"> · {{ r.specialitate }}</span>
        </div>
        <div class="reteta-doctor" *ngIf="!r.doctorNume || r.doctorNume === 'Auto'">
          <span class="label">Emis de:</span>
          <span class="muted">sistem automat</span>
        </div>

        <!-- Medicamente -->
        <div class="medicamente-list" *ngIf="r.medicamente && r.medicamente.length > 0">
          <div class="medicamente-title">Medicamente ({{ r.medicamente.length }})</div>
          <div *ngFor="let m of r.medicamente" class="medicament-item">
            <div class="med-name">{{ m.denumire }}</div>
            <div class="med-details">
              <span *ngIf="m.doza">{{ m.doza }}</span>
              <span *ngIf="m.frecventa"> · {{ m.frecventa }}</span>
              <span *ngIf="m.durataZile > 0"> · {{ m.durataZile }} zile</span>
            </div>
            <div *ngIf="m.instructiuni" class="med-instructiuni">{{ m.instructiuni }}</div>
          </div>
        </div>

        <!-- Fara medicamente -->
        <div *ngIf="!r.medicamente || r.medicamente.length === 0" class="no-med">
          <span *ngIf="r.autoGenerata == 1">
            Rețetă de evaluare — medicamentele vor fi prescrise de doctor la consultație.
          </span>
          <span *ngIf="r.autoGenerata != 1">Niciun medicament înregistrat.</span>
        </div>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .retete-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 1.25rem; }
    .reteta-card { padding: 1.25rem; border-left: 3px solid var(--fog); transition: border-color .2s; }
    .reteta-card:hover { border-left-color: var(--teal); }
    .reteta-auto { border-left-color: var(--amber); }
    .reteta-expirata { opacity: .65; }
    .reteta-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: .75rem; }
    .reteta-meta { display: flex; gap: .4rem; flex-wrap: wrap; }
    .reteta-data { font-size: .8rem; color: var(--muted); }
    .reteta-diagnostic { font-size: .9rem; margin-bottom: .5rem; color: var(--ink-soft); }
    .reteta-doctor { font-size: .85rem; margin-bottom: 1rem; }
    .label { color: var(--muted); font-size: .8rem; }
    .muted { color: var(--muted); }
    .medicamente-title { font-size: .8rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; margin-bottom: .6rem; }
    .medicamente-list { background: var(--surface); border-radius: 8px; padding: .75rem; }
    .medicament-item { padding: .5rem 0; border-bottom: 1px solid var(--fog); }
    .medicament-item:last-child { border-bottom: none; padding-bottom: 0; }
    .med-name { font-weight: 600; font-size: .9rem; margin-bottom: .15rem; }
    .med-details { font-size: .82rem; color: var(--ink-soft); }
    .med-instructiuni { font-size: .8rem; color: var(--muted); margin-top: .2rem; font-style: italic; }
    .no-med { font-size: .85rem; color: var(--muted); font-style: italic; padding: .5rem 0; line-height: 1.5; }
    .badge-gray { background: var(--fog); color: var(--ink-soft); }
    .badge-amber { background: rgba(245,158,11,.15); color: #b45309; }
    .empty-state { text-align: center; padding: 3.5rem; }
    .empty-icon { font-size: 3rem; margin-bottom: 1rem; }
    .loading-center { display: flex; align-items: center; gap: 1rem; padding: 3rem; color: var(--muted); }
    .spinner { width: 24px; height: 24px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alert { padding: .85rem 1.1rem; border-radius: 10px; margin-bottom: 1.25rem; font-size: .9rem; }
    .alert-error { background: rgba(240,66,99,.08); color: #be123c; border: 1px solid rgba(240,66,99,.2); }
    .card { background: var(--white); border-radius: 14px; box-shadow: var(--s1); border: 1px solid var(--fog); }
    .page-header { margin-bottom: 1.75rem; }
    .page-header h1 { font-size: 1.7rem; font-weight: 800; }
    .page-header p { color: var(--muted); margin-top: .25rem; font-size: .9rem; }
  `]
})
export class ReteteComponent implements OnInit {
  retete: any[] = [];
  isLoading = true;
  errorMsg = '';

  constructor(public auth: AuthService, private api: ApiService) {}

  ngOnInit() {
    this.api.getRetetePacient().subscribe({
      next: data => { this.retete = data; this.isLoading = false; },
      error: err => { this.errorMsg = err.message; this.isLoading = false; }
    });
  }
}