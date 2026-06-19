import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PacientNavbarComponent } from '../shared/pacient-navbar.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-programari',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, PacientNavbarComponent],
  template: `
<div class="page-wrap">
  <app-pacient-navbar></app-pacient-navbar>

  <div class="page-content">

    <!-- BLOCAT fara abonament -->
    <div *ngIf="!loadingProfil && !areAbonament" class="blocked-page">
      <div class="blocked-card card">
        <div class="blocked-icon">🔒</div>
        <h2>Abonament necesar</h2>
        <p>Programările sunt disponibile doar pentru pacienții cu abonament activ.</p>
        <a routerLink="/pacient/abonament" class="btn btn-primary">Activează abonament</a>
        <a routerLink="/pacient/dashboard" class="btn btn-ghost" style="margin-top:.5rem">← Dashboard</a>
      </div>
    </div>

    <div *ngIf="loadingProfil" class="loading-center">
      <div class="spinner"></div><span>Se verifică abonamentul...</span>
    </div>

    <ng-container *ngIf="!loadingProfil && areAbonament">
      <div class="dash-header">
        <div class="page-header">
          <h1>Programările mele</h1>
          <p>Istoricul și programările viitoare</p>
        </div>
        <a routerLink="/pacient/consultatie" class="btn btn-primary">+ Consultație nouă</a>
      </div>

      <div *ngIf="successMsg" class="alert alert-success">{{ successMsg }}</div>
      <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

      <div *ngIf="loading" class="loading-center">
        <div class="spinner"></div><span>Se încarcă...</span>
      </div>

      <div *ngIf="!loading && programari.length === 0" class="card empty" style="padding:3.5rem 2rem">
        <span class="empty-icon">📅</span>
        <h3>Nicio programare</h3>
        <p>Inițiați o consultație pentru a primi o programare automată cu un medic.</p>
        <a routerLink="/pacient/consultatie" class="btn btn-primary" style="margin-top:1.25rem">Începe o consultație</a>
      </div>

      <div *ngIf="!loading && programari.length > 0" class="prog-list">
        <div *ngFor="let p of programari" class="prog-card card" [class.viitoare]="isViitoare(p['dataOraStart'])">

          <!-- STATUS -->
          <div class="pc-status">
            <div class="status-pill" [ngClass]="'sp-'+p['stare']">{{ p['stare'] }}</div>
            <div class="pc-level" *ngIf="p['nivelComplexitate']">
              <span class="badge"
                [class.badge-green]="p['nivelComplexitate']===1"
                [class.badge-amber]="p['nivelComplexitate']===2"
                [class.badge-red]="p['nivelComplexitate']===3">
                {{ p['nivelComplexitate']===1?'Simplu':p['nivelComplexitate']===2?'Mediu':'Complex' }}
              </span>
            </div>
          </div>

          <!-- INFO -->
          <div class="pc-body">
            <div class="pc-datetime">
              <span class="pc-day">{{ p['dataOraStart'] | date:'EEEE, d MMMM yyyy' }}</span>
              <span class="pc-hour mono">{{ p['dataOraStart'] | date:'HH:mm' }}
                <ng-container *ngIf="p['dataOraSfarsit']"> — {{ p['dataOraSfarsit'] | date:'HH:mm' }}</ng-container>
              </span>
            </div>
            <div class="pc-meta">
              <span *ngIf="p['doctorNume']"><em>Dr.</em> {{ p['doctorNume'] }}</span>
              <span *ngIf="p['specialitate']">· {{ p['specialitate'] }}</span>
              <span *ngIf="p['durataMinute']">· {{ p['durataMinute'] }} min</span>
            </div>
            <div *ngIf="p['simptom1']" class="pc-simptom">
              <span class="pc-label">Motiv:</span> {{ p['simptom1'] }}
            </div>
            <div *ngIf="p['diagnosticProvizoriu1']" class="pc-diag">
              <span class="pc-label">Diagnostic provizoriu:</span> {{ p['diagnosticProvizoriu1'] }}
            </div>
          </div>

          <!-- ACTIUNI pacient -->
          <div class="pc-actions" *ngIf="isViitoare(p['dataOraStart'])">
            <!-- Confirmare programare (doar daca e IN_ASTEPTARE) -->
            <button
              *ngIf="p['stare']==='IN_ASTEPTARE'"
              class="btn btn-primary btn-sm"
              [disabled]="actionLoading===p['programareId']"
              (click)="confirma(p)">
              {{ actionLoading===p['programareId'] ? '...' : '✓ Confirmă' }}
            </button>
            <!-- Anulare (oricare stare viitoare, mai putin deja anulata) -->
            <button
              *ngIf="p['stare']!=='ANULATA' && p['stare']!=='FINALIZATA'"
              class="btn btn-outline-danger btn-sm"
              [disabled]="actionLoading===p['programareId']"
              (click)="confirmAnulare(p)">
              Anulează
            </button>
          </div>
        </div>
      </div>

      <!-- MODAL confirmare anulare -->
      <div class="modal-overlay" *ngIf="anulareTarget" (click)="anulareTarget=null">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Anulare programare</h3>
            <button class="modal-close" (click)="anulareTarget=null">✕</button>
          </div>
          <div class="modal-body">
            <div class="delete-warning">
              <div class="dw-icon">📅</div>
              <p>Ești sigur că vrei să anulezi programarea din <strong>{{ anulareTarget['dataOraStart'] | date:'dd MMMM yyyy, HH:mm' }}</strong>?</p>
              <p class="dw-sub" *ngIf="anulareTarget['doctorNume']">Dr. {{ anulareTarget['doctorNume'] }}</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-ghost" (click)="anulareTarget=null">Nu, păstrează</button>
            <button class="btn btn-danger" (click)="anuleaza()" [disabled]="actionLoading">
              {{ actionLoading ? 'Se anulează...' : 'Da, anulează' }}
            </button>
          </div>
        </div>
      </div>
    </ng-container>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }

    .blocked-page { display:flex; align-items:center; justify-content:center; min-height:60vh; }
    .blocked-card { text-align:center; padding:3rem 2.5rem; max-width:400px; display:flex; flex-direction:column; align-items:center; gap:.75rem; }
    .blocked-icon { font-size:3rem; margin-bottom:.5rem; }
    .blocked-card h2 { font-size:1.35rem; font-weight:800; }
    .blocked-card p { color:var(--muted); font-size:.9rem; }
    .blocked-card .btn { width:100%; margin-top:.25rem; }

    .dash-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:2rem; flex-wrap:wrap; gap:1rem; }
    .prog-list { display:flex; flex-direction:column; gap:1rem; }
    .prog-card { display:flex; gap:1.5rem; padding:1.5rem 1.75rem; align-items:flex-start; border-left:4px solid var(--fog); transition:box-shadow .18s; flex-wrap:wrap; }
    .prog-card:hover { box-shadow:var(--s2); }
    .prog-card.viitoare { border-left-color:var(--teal); }

    .pc-status { display:flex; flex-direction:column; gap:.6rem; align-items:center; min-width:90px; }
    .status-pill { font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.3px; padding:.25rem .65rem; border-radius:6px; text-align:center; white-space:nowrap; }
    .sp-CONFIRMATA   { background:#dbeafe; color:#1e40af; }
    .sp-FINALIZATA   { background:#d1fae5; color:#065f46; }
    .sp-ANULATA      { background:#fee2e2; color:#991b1b; }
    .sp-IN_ASTEPTARE { background:#fef3c7; color:#78350f; }

    .pc-body { flex:1; min-width:200px; }
    .pc-datetime { margin-bottom:.5rem; }
    .pc-day { display:block; font-size:.95rem; font-weight:700; color:var(--ink); text-transform:capitalize; }
    .pc-hour { font-size:.82rem; color:var(--muted); }
    .pc-meta { font-size:.875rem; color:var(--ink-soft); margin-bottom:.4rem; }
    .pc-meta em { font-style:normal; color:var(--muted); }
    .pc-simptom, .pc-diag { font-size:.82rem; color:var(--muted); }
    .pc-label { font-weight:600; color:var(--ink-soft); }
    .pc-level { margin-top:.25rem; }

    .pc-actions { display:flex; flex-direction:column; gap:.5rem; justify-content:center; min-width:110px; }
    .btn-sm { padding:.45rem .9rem; font-size:.8rem; }
    .btn-outline-danger {
      background:transparent; border:1.5px solid #fca5a5;
      color:#dc2626; border-radius:10px;
    }
    .btn-outline-danger:hover { background:#fee2e2; }
    .btn-danger { background:#dc2626; color:#fff; }
    .btn-danger:hover { background:#b91c1c; }

    /* MODAL */
    .modal-overlay { position:fixed; inset:0; background:rgba(10,22,40,.55); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:1000; padding:1rem; }
    .modal { background:var(--white); border-radius:20px; box-shadow:var(--s3); width:100%; max-width:440px; border:1px solid var(--fog); }
    .modal-header { display:flex; justify-content:space-between; align-items:center; padding:1.5rem 1.75rem; border-bottom:1px solid var(--fog); }
    .modal-header h3 { font-size:1.05rem; font-weight:800; }
    .modal-close { width:30px; height:30px; border-radius:8px; background:var(--surface); border:1px solid var(--fog); display:flex; align-items:center; justify-content:center; font-size:.85rem; cursor:pointer; }
    .modal-body { padding:1.5rem 1.75rem; }
    .modal-footer { display:flex; justify-content:flex-end; gap:.75rem; padding:1.25rem 1.75rem; border-top:1px solid var(--fog); }
    .delete-warning { text-align:center; }
    .dw-icon { font-size:2rem; margin-bottom:.75rem; }
    .delete-warning p { color:var(--ink-soft); font-size:.93rem; margin-bottom:.3rem; }
    .dw-sub { font-size:.82rem; color:var(--muted); }
  `]
})
export class ProgramariComponent implements OnInit {
  programari: any[] = [];
  loading = true;
  loadingProfil = true;
  areAbonament = false;
  actionLoading: string | null = null;
  anulareTarget: any = null;
  successMsg = '';
  errorMsg = '';
  private base = environment.apiUrl;

  constructor(private api: ApiService, public auth: AuthService, private http: HttpClient) {}

  ngOnInit(): void {
    // Abonează-te la stream — reacționează instant când abonamentul e cumpărat
    this.api.profil$.subscribe((p: any) => {
      if (p) {
        const wasInactiv = !this.areAbonament;
        this.areAbonament = p?.abonamentStare === 'ACTIV';
        this.loadingProfil = false;
        if (wasInactiv && this.areAbonament && this.programari.length === 0) {
          this.loadProgramari();
        }
      }
    });
    const cached = this.api.profilSnapshot;
    if (cached) {
      this.areAbonament = cached?.abonamentStare === 'ACTIV';
      this.loadingProfil = false;
      if (this.areAbonament) this.loadProgramari();
    } else {
      this.api.getProfil().subscribe({
        next: (p: any) => {
          this.areAbonament = p?.abonamentStare === 'ACTIV';
          this.loadingProfil = false;
          if (this.areAbonament) this.loadProgramari();
        },
        error: () => { this.loadingProfil = false; }
      });
    }
  }

  loadProgramari(): void {
    this.loading = true;
    this.api.getProgramari().subscribe({
      next: p => { this.programari = p; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  isViitoare(dataOra: string): boolean { return new Date(dataOra) > new Date(); }

  confirma(p: any): void {
    this.actionLoading = p['programareId'];
    this.errorMsg = '';
    this.http.patch(`${this.base}/pacient/programari/${p['programareId']}/confirma`, {}).subscribe({
      next: () => {
        p['stare'] = 'CONFIRMATA';
        this.actionLoading = null;
        this.showSuccess('Programare confirmată cu succes.');
      },
      error: () => {
        this.actionLoading = null;
        this.errorMsg = 'Eroare la confirmare. Încearcă din nou.';
      }
    });
  }

  confirmAnulare(p: any): void { this.anulareTarget = p; this.errorMsg = ''; }

  anuleaza(): void {
    if (!this.anulareTarget) return;
    this.actionLoading = this.anulareTarget['programareId'];
    this.http.patch(`${this.base}/pacient/programari/${this.anulareTarget['programareId']}/anuleaza`, {}).subscribe({
      next: () => {
        this.anulareTarget['stare'] = 'ANULATA';
        this.actionLoading = null;
        this.anulareTarget = null;
        this.showSuccess('Programare anulată.');
      },
      error: () => {
        this.actionLoading = null;
        this.errorMsg = 'Eroare la anulare.';
        this.anulareTarget = null;
      }
    });
  }

  private showSuccess(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => this.successMsg = '', 4000);
  }
}