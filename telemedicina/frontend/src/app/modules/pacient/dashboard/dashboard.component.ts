import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <a routerLink="/pacient/dashboard" class="navbar-brand">
      <div class="brand-mark">+</div>TeleMedicina
    </a>
    <div class="navbar-nav">
      <a routerLink="/pacient/dashboard"  routerLinkActive="active" class="nav-link"><span class="nav-icon">◈</span> Dashboard</a>
      <a routerLink="/pacient/consultatie" routerLinkActive="active" class="nav-link" [class.nav-link-locked]="!areAbonament">
        <span class="nav-icon">♥</span> Consultație
        <span *ngIf="!areAbonament" class="nav-lock">🔒</span>
      </a>
      <a routerLink="/pacient/programari" routerLinkActive="active" class="nav-link" [class.nav-link-locked]="!areAbonament">
        <span class="nav-icon">◷</span> Programări
        <span *ngIf="!areAbonament" class="nav-lock">🔒</span>
      </a>
      <a routerLink="/pacient/retete"    routerLinkActive="active" class="nav-link"><span class="nav-icon">◉</span> Rețete</a>
      <a routerLink="/pacient/trimiteri" routerLinkActive="active" class="nav-link"><span class="nav-icon">↗</span> Trimiteri</a>
      <a routerLink="/pacient/abonament" routerLinkActive="active" class="nav-link"><span class="nav-icon">◇</span> Abonament</a>
      <a routerLink="/pacient/plati"     routerLinkActive="active" class="nav-link"><span class="nav-icon">💳</span> Plăți</a>
    </div>
    <div class="navbar-end">
      <div class="nav-avatar">{{ getInitials() }}</div>
      <div class="nav-meta" *ngIf="profil">
        <span class="nav-name">{{ profil.prenume }} {{ profil.nume }}</span>
        <span class="nav-role">Pacient</span>
      </div>
      <button class="btn-nav-logout" (click)="logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">
    <div class="dash-header">
      <div>
        <h1>Bună ziua, {{ profil?.prenume || 'Pacient' }} 👋</h1>
        <p>{{ today | date:'EEEE, d MMMM yyyy' }}</p>
      </div>
      <a *ngIf="areAbonament"  routerLink="/pacient/consultatie" class="btn btn-primary">+ Consultație nouă</a>
      <a *ngIf="!areAbonament" routerLink="/pacient/abonament"  class="btn btn-primary">Activează abonament</a>
    </div>

    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="successMsg" class="alert alert-success">{{ successMsg }}</div>

    <div *ngIf="isLoading" class="loading-center">
      <div class="spinner"></div><span>Se încarcă datele...</span>
    </div>

    <div *ngIf="!isLoading">

      <!-- BANNER fara abonament -->
      <div *ngIf="!areAbonament" class="sub-banner">
        <div class="sub-banner-left">
          <div class="sub-banner-icon">🔒</div>
          <div>
            <strong>Abonament necesar</strong>
            <p>Pentru a accesa consultații și toate serviciile medicale, ai nevoie de un abonament activ.</p>
          </div>
        </div>
        <a routerLink="/pacient/abonament" class="btn btn-primary">Activează acum</a>
      </div>

      <!-- KPI CARDS -->
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-left">
            <div class="stat-label">Abonament</div>
            <div class="stat-value">
              <span class="badge" [class.badge-green]="areAbonament" [class.badge-red]="!areAbonament">
                {{ profil?.abonamentStare || 'INACTIV' }}
              </span>
              <div *ngIf="profil?.abonamentTip" class="stat-sub">{{ profil.abonamentTip }} · expiră {{ profil.abonamentExpira }}</div>
            </div>
          </div>
          <div class="stat-icon stat-teal">💊</div>
        </div>

        <div class="stat-card">
          <div class="stat-left">
            <div class="stat-label">Vârsta</div>
            <div class="stat-value">{{ profil?.varsta || 0 }} <small>ani</small></div>
          </div>
          <div class="stat-icon stat-blue">👤</div>
        </div>

        <div class="stat-card">
          <div class="stat-left">
            <div class="stat-label">Afecțiuni cronice</div>
            <div class="stat-value">{{ afectiuni.length }}</div>
          </div>
          <div class="stat-icon stat-purple">⚕</div>
        </div>

        <div class="stat-card">
          <div class="stat-left">
            <div class="stat-label">Consultații totale</div>
            <div class="stat-value">{{ istoric.length }}</div>
          </div>
          <div class="stat-icon stat-amber">📋</div>
        </div>
      </div>

      <!-- LOCKED services fara abonament -->
      <div *ngIf="!areAbonament" class="locked-services">
        <h3 class="locked-title">Servicii disponibile cu abonament</h3>
        <div class="locked-grid">
          <div class="locked-card"><div class="locked-icon">🎥</div><h4>Consultație video</h4><p>Consultații live cu medici specialiști în timp real.</p><span class="badge badge-amber">Necesită abonament</span></div>
          <div class="locked-card"><div class="locked-icon">📅</div><h4>Programări</h4><p>Programează consultații cu medicii tăi preferați.</p><span class="badge badge-amber">Necesită abonament</span></div>
          <div class="locked-card"><div class="locked-icon">🤖</div><h4>Diagnostic AI</h4><p>Analiză automată a simptomelor cu diagnostic provizoriu.</p><span class="badge badge-amber">Necesită abonament</span></div>
          <div class="locked-card"><div class="locked-icon">💊</div><h4>Rețete digitale</h4><p>Rețete generate automat și dosarul tău medical complet.</p><span class="badge badge-amber">Necesită abonament</span></div>
        </div>
      </div>

      <!-- MAIN GRID cu abonament -->
      <div *ngIf="areAbonament" class="main-grid">

        <!-- AFECTIUNI cu editare/stergere -->
        <section class="card panel">
          <div class="panel-head">
            <h3>Afecțiuni cronice</h3>
            <button class="btn-icon" (click)="toggleAfectiuniForm()" [title]="showAfectiuniForm ? 'Închide' : 'Adaugă'">
              {{ showAfectiuniForm ? '✕' : '+' }}
            </button>
          </div>

          <div *ngIf="afectiuni.length === 0 && !showAfectiuniForm" class="empty">
            <span class="empty-icon">🩺</span><p>Nicio afecțiune înregistrată</p>
          </div>

          <div class="chips-wrap">
            <div *ngFor="let a of afectiuni" class="chip" [class.chip-editing]="editAfectiuneId === a.id">
              <!-- View mode -->
              <ng-container *ngIf="editAfectiuneId !== a.id">
                <span class="chip-dot" [ngClass]="'cdot-' + a.categorie"></span>
                <strong>{{ a.denumire }}</strong>
                <span class="chip-cat">{{ a.categorie }}</span>
                <div class="chip-actions">
                  <button class="chip-btn" (click)="startEditAfectiune(a)" title="Editează">✏</button>
                  <button class="chip-btn chip-btn-del" (click)="stergeAfectiune(a.id)" title="Șterge">✕</button>
                </div>
              </ng-container>
              <!-- Edit mode inline -->
              <ng-container *ngIf="editAfectiuneId === a.id">
                <input [(ngModel)]="editAfectiuneNume" class="chip-input" placeholder="Denumire"/>
                <select [(ngModel)]="editAfectiuneCategorie" class="chip-select">
                  <option value="DIABET">Diabet</option>
                  <option value="HIPERTENSIUNE">Hipertensiune</option>
                  <option value="ALERGIE">Alergie</option>
                  <option value="CARDIAC">Cardiac</option>
                  <option value="DIGESTIV">Digestiv</option>
                  <option value="RESPIRATOR">Respirator</option>
                  <option value="ALT">Alt</option>
                </select>
                <button class="chip-btn chip-btn-save" (click)="salveazaEditAfectiune(a.id)">✓</button>
                <button class="chip-btn" (click)="cancelEditAfectiune()">✕</button>
              </ng-container>
            </div>
          </div>

          <form *ngIf="showAfectiuniForm" [formGroup]="afectiuneForm" (ngSubmit)="adaugaAfectiune()" class="add-form">
            <input formControlName="denumire" placeholder="Denumire afecțiune...">
            <select formControlName="categorie">
              <option value="DIABET">Diabet</option>
              <option value="HIPERTENSIUNE">Hipertensiune</option>
              <option value="ALERGIE">Alergie</option>
              <option value="CARDIAC">Cardiac</option>
              <option value="DIGESTIV">Digestiv</option>
              <option value="RESPIRATOR">Respirator</option>
              <option value="ALT">Alt</option>
            </select>
            <button type="submit" class="btn btn-primary" [disabled]="isSubmitting || afectiuneForm.invalid">
              {{ isSubmitting ? '...' : 'Adaugă' }}
            </button>
          </form>
        </section>

        <!-- ISTORIC cu mapare corecta a campurilor -->
        <section class="card panel">
          <div class="panel-head">
            <h3>Istoric recent</h3>
            <a routerLink="/pacient/retete" class="btn-link">vezi toate →</a>
          </div>

          <div *ngIf="istoric.length === 0" class="empty">
            <span class="empty-icon">📋</span><p>Nu ai consultații anterioare</p>
          </div>

          <div class="history-list">
            <div *ngFor="let item of istoric | slice:0:6" class="history-row">
              <span class="badge hist-badge"
                [class.badge-blue]="tipIntrare(item) === 'CONSULTATIE'"
                [class.badge-green]="tipIntrare(item) === 'RETETA' || tipIntrare(item) === 'RETETA_AUTO'"
                [class.badge-amber]="tipIntrare(item) === 'TRIMITERE'"
                [class.badge-purple]="tipIntrare(item) === 'EVALUARE_AUTO'">
                {{ tipLabel(tipIntrare(item)) }}
              </span>
              <span class="hist-diag">{{ diagnosticItem(item) }}</span>
              <span class="hist-date mono">{{ dataItem(item) | date:'dd.MM.yy' }}</span>
            </div>
          </div>
        </section>
      </div>

      <!-- CTA -->
      <div *ngIf="areAbonament" class="cta-card card">
        <div class="cta-text">
          <h3>Ai simptome noi?</h3>
          <p>Sistemul va analiza simptomele, va genera o fișă medicală și va prescrie tratament sau va programa o consultație.</p>
        </div>
        <a routerLink="/pacient/consultatie" class="btn btn-primary">Începe consultație →</a>
      </div>

    </div>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }
    .dash-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:2rem; gap:1rem; flex-wrap:wrap; }
    .dash-header h1 { font-size:1.6rem; font-weight:800; letter-spacing:-.3px; }
    .dash-header p { color:var(--muted); font-size:.875rem; margin-top:.25rem; }
    .sub-banner { display:flex; align-items:center; justify-content:space-between; gap:1.5rem; flex-wrap:wrap; background:var(--ink); border-radius:14px; padding:1.5rem 2rem; margin-bottom:1.75rem; }
    .sub-banner-left { display:flex; align-items:center; gap:1rem; flex:1; }
    .sub-banner-icon { font-size:1.8rem; flex-shrink:0; }
    .sub-banner-left strong { color:var(--white); display:block; font-size:1rem; margin-bottom:.25rem; }
    .sub-banner-left p { color:var(--subtle); font-size:.85rem; margin:0; }
    .nav-link-locked { opacity:.65; }
    .nav-lock { font-size:.7rem; margin-left:.1rem; }
    .stat-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1.25rem; margin-bottom:1.75rem; }
    .stat-card { background:var(--white); border-radius:14px; border:1px solid var(--fog); padding:1.25rem 1.4rem; display:flex; justify-content:space-between; align-items:center; box-shadow:var(--s1); }
    .stat-label { font-size:.75rem; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-bottom:.4rem; }
    .stat-value { font-size:1.6rem; font-weight:800; color:var(--ink); }
    .stat-value small { font-size:1rem; font-weight:500; color:var(--muted); }
    .stat-sub { font-size:.72rem; color:var(--muted); margin-top:.2rem; font-weight:400; }
    .stat-icon { width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.3rem; flex-shrink:0; }
    .stat-teal { background:var(--teal-pale); } .stat-blue { background:#dbeafe; } .stat-purple { background:#ede9fe; } .stat-amber { background:#fef3c7; }
    .locked-services { margin-bottom:1.75rem; }
    .locked-title { font-size:1rem; font-weight:700; color:var(--ink-soft); margin-bottom:1rem; }
    .locked-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1rem; }
    .locked-card { background:var(--white); border-radius:14px; border:1px solid var(--fog); padding:1.5rem; text-align:center; box-shadow:var(--s1); }
    .locked-icon { font-size:2rem; margin-bottom:.75rem; filter:grayscale(1); opacity:.5; }
    .locked-card h4 { font-size:.9rem; font-weight:700; margin-bottom:.4rem; color:var(--ink-soft); }
    .locked-card p { font-size:.8rem; color:var(--muted); margin-bottom:.75rem; line-height:1.5; }
    .main-grid { display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; margin-bottom:1.75rem; }
    .panel { padding:1.5rem; }
    .panel-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.25rem; padding-bottom:1rem; border-bottom:1px solid var(--fog); }
    .panel-head h3 { font-size:1rem; font-weight:700; margin:0; }
    .btn-link { font-size:.78rem; color:var(--teal); font-weight:600; text-decoration:none; }
    .btn-icon { width:30px; height:30px; border-radius:8px; background:var(--surface); border:1px solid var(--fog); color:var(--ink-soft); font-size:1rem; display:flex; align-items:center; justify-content:center; transition:all .18s; cursor:pointer; }
    .btn-icon:hover { background:var(--teal-pale); border-color:var(--teal); color:var(--teal); }
    .chips-wrap { display:flex; flex-wrap:wrap; gap:.5rem; margin-bottom:.75rem; }
    .chip { display:flex; align-items:center; gap:.45rem; background:var(--surface); border:1px solid var(--fog); border-radius:8px; padding:.4rem .65rem; font-size:.82rem; transition:border-color .15s; }
    .chip:hover { border-color:var(--teal); }
    .chip-editing { border-color:var(--teal); background:var(--teal-pale); }
    .chip-dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }
    .cdot-DIABET{background:#f59e0b;} .cdot-HIPERTENSIUNE{background:#ef4444;} .cdot-ALERGIE{background:#8b5cf6;} .cdot-CARDIAC{background:#ec4899;} .cdot-DIGESTIV{background:#06b6d4;} .cdot-RESPIRATOR{background:#3b82f6;} .cdot-ALT{background:#9ca3af;}
    .chip strong { font-weight:600; color:var(--ink); }
    .chip-cat { color:var(--muted); font-size:.72rem; }
    .chip-actions { display:flex; gap:.2rem; margin-left:.25rem; }
    .chip-btn { background:none; border:none; cursor:pointer; padding:.1rem .25rem; border-radius:4px; font-size:.8rem; color:var(--muted); transition:all .15s; }
    .chip-btn:hover { background:var(--fog); color:var(--ink); }
    .chip-btn-del:hover { background:#fee2e2; color:#dc2626; }
    .chip-btn-save:hover { background:#d1fae5; color:#059669; }
    .chip-input { border:1px solid var(--teal); border-radius:6px; padding:.2rem .5rem; font-size:.82rem; width:130px; outline:none; }
    .chip-select { border:1px solid var(--teal); border-radius:6px; padding:.2rem .4rem; font-size:.78rem; outline:none; }
    .add-form { display:flex; gap:.5rem; flex-wrap:wrap; padding-top:1rem; border-top:1px solid var(--fog); margin-top:.75rem; }
    .add-form input, .add-form select { flex:1; min-width:120px; font-size:.84rem; padding:.52rem .75rem; }
    .history-list { display:flex; flex-direction:column; }
    .history-row { display:flex; align-items:center; gap:.75rem; padding:.65rem 0; border-bottom:1px solid var(--fog); font-size:.875rem; }
    .history-row:last-child { border-bottom:none; }
    .hist-badge { font-size:.7rem; white-space:nowrap; flex-shrink:0; }
    .hist-diag { flex:1; color:var(--ink-soft); font-size:.85rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hist-date { color:var(--muted); font-size:.75rem; white-space:nowrap; }
    .badge-purple { background:rgba(139,92,246,.1); color:#5b21b6; }
    .cta-card { display:flex; align-items:center; justify-content:space-between; gap:2rem; padding:2rem 2.5rem; background:var(--ink); border:none; }
    .cta-card .cta-text h3 { color:var(--white); margin-bottom:.4rem; }
    .cta-card .cta-text p { color:var(--subtle); font-size:.9rem; max-width:500px; }
    .loading-center { display:flex; align-items:center; gap:1rem; padding:3rem; color:var(--muted); }
    .spinner { width:24px; height:24px; border:2px solid var(--fog); border-top-color:var(--teal); border-radius:50%; animation:spin .8s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .alert { padding:.85rem 1.1rem; border-radius:10px; margin-bottom:1.25rem; font-size:.9rem; }
    .alert-error { background:rgba(240,66,99,.08); color:#be123c; border:1px solid rgba(240,66,99,.2); }
    .alert-success { background:rgba(16,201,126,.08); color:#065f46; border:1px solid rgba(16,201,126,.2); }
    .empty { text-align:center; padding:2rem 1rem; color:var(--muted); }
    .empty-icon { font-size:2rem; display:block; margin-bottom:.5rem; }
    @media(max-width:1100px) { .stat-grid{grid-template-columns:repeat(2,1fr);} .locked-grid{grid-template-columns:repeat(2,1fr);} }
    @media(max-width:768px) { .main-grid{grid-template-columns:1fr;} .cta-card{flex-direction:column;align-items:flex-start;} }
    @media(max-width:480px) { .stat-grid{grid-template-columns:1fr;} .locked-grid{grid-template-columns:1fr;} }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  profil: any;
  afectiuni: any[] = [];
  istoric: any[] = [];
  today = new Date();
  showAfectiuniForm = false;
  afectiuneForm: FormGroup;
  isLoading = true;
  isSubmitting = false;
  errorMsg = '';
  successMsg = '';
  editAfectiuneId: string | null = null;
  editAfectiuneNume = '';
  editAfectiuneCategorie = '';

  private destroy$ = new Subject<void>();

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private fb: FormBuilder,
    private router: Router
  ) {
    this.afectiuneForm = this.fb.group({
      denumire: ['', Validators.required],
      categorie: ['DIABET']
    });
  }

  get areAbonament(): boolean {
    return this.profil?.abonamentStare === 'ACTIV';
  }

  ngOnInit(): void { this.loadData(); }
  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  loadData(): void {
    this.isLoading = true;
    this.errorMsg = '';

    this.api.profil$.pipe(takeUntil(this.destroy$)).subscribe((p: any) => {
      if (p) this.profil = p;
    });

    this.api.getProfil().pipe(takeUntil(this.destroy$)).subscribe({
      next: (p: any) => { this.profil = p; },
      error: () => { this.errorMsg = 'Eroare la încărcarea profilului'; }
    });

    this.api.getAfectiuni().pipe(takeUntil(this.destroy$)).subscribe({
      next: (a: any) => { this.afectiuni = a || []; },
      error: () => { this.afectiuni = []; }
    });

    this.api.getIstoric().pipe(takeUntil(this.destroy$)).subscribe({
      next: (i: any) => { this.istoric = i || []; this.isLoading = false; },
      error: () => { this.istoric = []; this.isLoading = false; }
    });
  }
  tipIntrare(item: any): string {
    return item['tipIntrare'] || item['TIP_INTRARE'] || '';
  }

  diagnosticItem(item: any): string {
    return item['diagnosticConfirmat'] || item['DIAGNOSTIC_CONFIRMAT']
      || item['diagnosticProvizoriu1'] || item['DIAGNOSTIC_PROVIZORIU_1']
      || item['retetaDiagnostic'] || item['RETETA_DIAGNOSTIC']
      || item['trimitereDestinatie'] || item['TRIMITERE_DESTINATIE']
      || '—';
  }

  dataItem(item: any): any {
    return item['inregistratLa'] || item['INREGISTRAT_LA'];
  }

  tipLabel(tip: string): string {
    const m: Record<string, string> = {
      CONSULTATIE: 'Consultație',
      RETETA: 'Rețetă',
      RETETA_AUTO: 'Rețetă auto',
      TRIMITERE: 'Trimitere',
      EVALUARE_AUTO: 'Evaluare'
    };
    return m[tip] || tip || '—';
  }

  toggleAfectiuniForm(): void {
    this.showAfectiuniForm = !this.showAfectiuniForm;
    this.cancelEditAfectiune();
  }

  adaugaAfectiune(): void {
    if (this.afectiuneForm.invalid || this.isSubmitting) return;
    this.isSubmitting = true;
    this.api.adaugaAfectiune(this.afectiuneForm.value).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.showAfectiuniForm = false;
        this.afectiuneForm.reset({ categorie: 'DIABET' });
        this.reloadAfectiuni();
        this.showSuccess('Afecțiune adăugată.');
      },
      error: (e: any) => { this.isSubmitting = false; this.errorMsg = e.message || 'Eroare la salvare'; }
    });
  }

  startEditAfectiune(a: any): void {
    this.editAfectiuneId = a.id;
    this.editAfectiuneNume = a.denumire;
    this.editAfectiuneCategorie = a.categorie;
    this.showAfectiuniForm = false;
  }

  cancelEditAfectiune(): void {
    this.editAfectiuneId = null;
    this.editAfectiuneNume = '';
    this.editAfectiuneCategorie = '';
  }

  salveazaEditAfectiune(id: string): void {
    if (!this.editAfectiuneNume.trim()) return;
    this.api.updateAfectiune(id, {
      denumire: this.editAfectiuneNume.trim(),
      categorie: this.editAfectiuneCategorie
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.cancelEditAfectiune(); this.reloadAfectiuni(); this.showSuccess('Afecțiune actualizată.'); },
      error: (e: any) => { this.errorMsg = e.message || 'Eroare la actualizare'; }
    });
  }

  stergeAfectiune(id: string): void {
    if (!confirm('Sigur doriți să ștergeți această afecțiune?')) return;
    this.api.deleteAfectiune(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => { this.reloadAfectiuni(); this.showSuccess('Afecțiune ștearsă.'); },
      error: (e: any) => { this.errorMsg = e.message || 'Eroare la ștergere'; }
    });
  }

  private reloadAfectiuni(): void {
    this.api.getAfectiuni().pipe(takeUntil(this.destroy$)).subscribe({
      next: (a: any) => { this.afectiuni = a || []; this.isSubmitting = false; },
      error: () => { this.isSubmitting = false; }
    });
  }

  private showSuccess(msg: string): void {
    this.successMsg = msg;
    setTimeout(() => this.successMsg = '', 3000);
  }

  logout(): void { this.auth.logout(); }

  getInitials(): string {
    if (!this.profil) return 'P';
    return ((this.profil.prenume?.[0] || '') + (this.profil.nume?.[0] || '')).toUpperCase();
  }
}