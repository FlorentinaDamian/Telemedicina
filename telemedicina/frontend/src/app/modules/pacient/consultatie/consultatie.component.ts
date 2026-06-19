import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { PacientNavbarComponent } from '../shared/pacient-navbar.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { FisaGenerataResponse, EvaluareResponse } from '../../../core/models/models';

@Component({
  selector: 'app-consultatie',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive, PacientNavbarComponent],
  template: `
<div class="page-wrap">
  <app-pacient-navbar></app-pacient-navbar>

  <div class="page-content">

    <!-- BLOCAT fara abonament -->
    <div *ngIf="!loadingProfil && !areAbonament" class="blocked-page">
      <div class="blocked-card card">
        <div class="blocked-icon">🔒</div>
        <h2>Abonament necesar</h2>
        <p>Consultațiile sunt disponibile doar pentru pacienții cu abonament activ.</p>
        <a routerLink="/pacient/abonament" class="btn btn-primary">Activează abonament</a>
        <a routerLink="/pacient/dashboard" class="btn btn-ghost">← Dashboard</a>
      </div>
    </div>

    <div *ngIf="loadingProfil" class="loading-center">
      <div class="spinner"></div><span>Se verifică abonamentul...</span>
    </div>

    <ng-container *ngIf="!loadingProfil && areAbonament">

      <!-- HEADER + STEPS -->
      <div class="cons-header">
        <div>
          <h1 class="cons-title">Consultație nouă</h1>
          <p class="cons-sub">Urmați cei 3 pași pentru a primi un diagnostic provizoriu</p>
        </div>
        <div class="progress-steps">
          <div class="pstep" [class.done]="pas>=1" [class.cur]="pas===1">
            <div class="pstep-num">{{ pas>1 ? '✓' : '1' }}</div>
            <span>Simptome</span>
          </div>
          <div class="pline" [class.done]="pas>=2"></div>
          <div class="pstep" [class.done]="pas>=2" [class.cur]="pas===2">
            <div class="pstep-num">{{ pas>2 ? '✓' : '2' }}</div>
            <span>Fișă medicală</span>
          </div>
          <div class="pline" [class.done]="pas>=3"></div>
          <div class="pstep" [class.done]="pas>=3" [class.cur]="pas===3">
            <div class="pstep-num">3</div>
            <span>Rezultat</span>
          </div>
        </div>
      </div>

      <!-- PAS 1 — Simptome -->
      <div class="cons-body" *ngIf="pas===1 && !urgenta">
        <div class="card cons-card">
          <div class="cons-card-header">
            <div class="cons-icon">🩺</div>
            <div>
              <h2>Ce simptome aveți?</h2>
              <p>Introduceți până la 3 simptome principale. Sistemul le va analiza automat.</p>
            </div>
          </div>
          <div *ngIf="eroare" class="form-error">{{ eroare }}</div>
          <form [formGroup]="simptomeForm" (ngSubmit)="startConsultatie()">
            <div class="form-group">
              <label class="form-label">Simptom principal <span class="req">*</span></label>
              <input formControlName="simptom1" placeholder="ex: febră, durere de cap, vărsături">
            </div>
            <div class="form-grid2">
              <div class="form-group">
                <label class="form-label">Al doilea simptom <span class="opt">(opțional)</span></label>
                <input formControlName="simptom2" placeholder="ex: dureri abdominale">
              </div>
              <div class="form-group">
                <label class="form-label">Al treilea simptom <span class="opt">(opțional)</span></label>
                <input formControlName="simptom3" placeholder="ex: tuse">
              </div>
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="simptomeForm.invalid || loading">
              <span *ngIf="!loading">Generează fișă medicală →</span>
              <span *ngIf="loading" class="btn-loading"><span class="spinner"></span> Se analizează...</span>
            </button>
          </form>
        </div>
      </div>

      <!-- URGENTA -->
      <div class="cons-body" *ngIf="urgenta">
        <div class="card cons-card urgenta-card">
          <div class="urg-icon">⚠</div>
          <h2>Urgență detectată!</h2>
          <p>Pe baza simptomelor declarate, sistemul a identificat o posibilă urgență medicală.</p>
          <div class="urg-box"><strong>Prezentați-vă imediat la UPU sau sunați la <span>112</span></strong></div>
          <a routerLink="/pacient/dashboard" class="btn btn-ghost">← Înapoi la dashboard</a>
        </div>
      </div>

      <!-- PAS 2 — Fisa -->
      <div class="cons-body" *ngIf="pas===2 && !urgenta && fisa">
        <div class="card cons-card">
          <div class="cons-card-header">
            <div class="cons-icon">📋</div>
            <div>
              <h2>Completați fișa medicală</h2>
              <p>Răspundeți la întrebările de mai jos pentru o evaluare corectă.</p>
            </div>
          </div>
          <div *ngIf="eroare" class="form-error">{{ eroare }}</div>
          <form [formGroup]="fisaForm" (ngSubmit)="completeazaFisa()">
            <div class="questions-list">
              <div *ngFor="let q of fisa.intrebari; let i=index" class="question-item">
                <div class="q-num">{{ i+1 }}</div>
                <div class="q-body">
                  <p class="q-text">{{ q.text }}<span *ngIf="q.obligatoriu" class="req"> *</span></p>
                  <input *ngIf="q.tip==='TEXT_LIBER'" [formControlName]="q.id" type="text" class="q-input">
                  <div *ngIf="q.tip==='GRILA'" class="radio-group">
                    <label *ngFor="let opt of q.optiuni" class="radio-opt">
                      <input type="radio" [name]="q.id" [value]="opt" (change)="setRadio(q.id,opt)" [checked]="radio[q.id]===opt">
                      <span>{{ opt }}</span>
                    </label>
                  </div>
                  <label *ngIf="q.tip==='CHECKBOX'" class="checkbox-opt">
                    <input type="checkbox" [formControlName]="q.id">
                    <span>Da, confirm</span>
                  </label>
                </div>
              </div>
            </div>
            <button type="submit" class="btn btn-primary" [disabled]="loading">
              <span *ngIf="!loading">Trimite fișa →</span>
              <span *ngIf="loading" class="btn-loading"><span class="spinner"></span> Se evaluează...</span>
            </button>
          </form>
        </div>
      </div>

      <!-- PAS 3 — Rezultat -->
      <div *ngIf="pas===3 && evaluare">

        <!-- Diagnostic -->
        <div class="card result-diag">
          <div class="rd-left">
            <div class="rd-label">Diagnostic provizoriu</div>
            <div class="rd-chips">
              <span class="diag-chip chip-blue">{{ evaluare.diagnostic1 }}</span>
              <span class="diag-chip chip-purple" *ngIf="evaluare.diagnostic2">{{ evaluare.diagnostic2 }}</span>
            </div>
          </div>
          <div class="rd-nivel" [ngClass]="'nivel-'+evaluare.nivelComplexitate">
            <div class="nivel-label">Nivel</div>
            <div class="nivel-val">{{ evaluare.nivelComplexitate===1?'Simplu':evaluare.nivelComplexitate===2?'Mediu':'Complex' }}</div>
          </div>
        </div>

        <!-- Reteta -->
        <div class="card result-section" *ngIf="evaluare.reteta && getMedicamente().length > 0">
          <div class="rs-header">
            <div class="rs-icon-wrap">💊</div>
            <div>
              <h3>Rețetă automată generată</h3>
              <p *ngIf="evaluare.reteta.diagnosticAsociat">Diagnostic asociat: <strong>{{ evaluare.reteta.diagnosticAsociat }}</strong></p>
            </div>
          </div>
          <div class="med-grid">
            <div class="med-card" *ngFor="let m of getMedicamente()">
              <div class="med-name">{{ m.denumire }}</div>
              <div class="med-details">
                <div class="med-row"><span class="med-lbl">Doză</span><span class="med-val">{{ m.doza }}</span></div>
                <div class="med-row"><span class="med-lbl">Frecvență</span><span class="med-val">{{ m.frecventa }}</span></div>
                <div class="med-row"><span class="med-lbl">Durată</span><span class="med-val">{{ m.durataZile }} zile</span></div>
                <div class="med-row full" *ngIf="m.instructiuni"><span class="med-lbl">Instrucțiuni</span><span class="med-val">{{ m.instructiuni }}</span></div>
              </div>
            </div>
          </div>
          <!-- fallback tabel daca grid nu e preferat -->
          <div *ngIf="getMedicamente().length === 0" class="empty-reteta">
            <p>Niciun medicament prescris.</p>
          </div>
        </div>

        <!-- Reteta goala dar exista obiectul -->
        <div class="card result-section" *ngIf="evaluare.reteta && getMedicamente().length === 0">
          <div class="rs-header">
            <div class="rs-icon-wrap">💊</div>
            <div><h3>Rețetă</h3></div>
          </div>
          <p class="text-muted">Nu s-au prescris medicamente pentru acest caz.</p>
        </div>

        <!-- Programare -->
        <div class="card result-section" *ngIf="evaluare.programare">
          <div class="rs-header">
            <div class="rs-icon-wrap">📅</div>
            <div><h3>Programare creată automat</h3></div>
          </div>
          <div class="prog-details">
            <div class="prog-det-item">
              <span class="pd-label">Doctor</span>
              <span class="pd-val">Dr. {{ evaluare.programare.doctorNume }}</span>
            </div>
            <div class="prog-det-item">
              <span class="pd-label">Data și ora</span>
              <span class="pd-val">{{ evaluare.programare.dataOraStart | date:'dd MMMM yyyy, HH:mm' }}</span>
            </div>
            <div class="prog-det-item">
              <span class="pd-label">Durată</span>
              <span class="pd-val">{{ evaluare.programare.durataMinute }} minute</span>
            </div>
            <div class="prog-det-item">
              <span class="pd-label">Status</span>
              <span class="pd-val"><span class="badge badge-amber">{{ evaluare.programare.stare || 'IN_ASTEPTARE' }}</span></span>
            </div>
          </div>
        </div>

        <!-- Actiuni -->
        <div class="result-actions">
          <a routerLink="/pacient/programari" class="btn btn-ghost" *ngIf="evaluare.programare">📅 Vezi programările</a>
          <a routerLink="/pacient/consultatie" class="btn btn-ghost" (click)="reset()">+ Consultație nouă</a>
          <a routerLink="/pacient/dashboard" class="btn btn-primary">← Dashboard</a>
        </div>

      </div>
    </ng-container>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }

    .blocked-page { display:flex; align-items:center; justify-content:center; min-height:60vh; }
    .blocked-card { text-align:center; padding:3rem 2.5rem; max-width:440px; display:flex; flex-direction:column; align-items:center; gap:.75rem; }
    .blocked-icon { font-size:3rem; margin-bottom:.5rem; }
    .blocked-card h2 { font-size:1.35rem; font-weight:800; }
    .blocked-card p { color:var(--muted); font-size:.9rem; }
    .blocked-card .btn { width:100%; margin-top:.25rem; }

    /* HEADER */
    .cons-header {
      display:flex; justify-content:space-between; align-items:flex-start;
      flex-wrap:wrap; gap:1.5rem; margin-bottom:2rem;
    }
    .cons-title { font-size:1.75rem; font-weight:800; letter-spacing:-.4px; margin-bottom:.25rem; }
    .cons-sub { color:var(--muted); font-size:.9rem; }

    /* STEPS */
    .progress-steps { display:flex; align-items:center; gap:.5rem; }
    .pstep { display:flex; flex-direction:column; align-items:center; gap:.35rem; }
    .pstep-num { width:30px; height:30px; border-radius:50%; border:2px solid var(--fog); background:var(--white); display:flex; align-items:center; justify-content:center; font-size:.75rem; font-weight:700; color:var(--muted); }
    .pstep span { font-size:.72rem; color:var(--muted); white-space:nowrap; }
    .pstep.cur .pstep-num { border-color:var(--ink); background:var(--ink); color:var(--white); }
    .pstep.cur span { color:var(--ink); font-weight:600; }
    .pstep.done .pstep-num { border-color:var(--teal); background:var(--teal); color:var(--ink); font-size:.85rem; }
    .pstep.done span { color:var(--teal-dark); }
    .pline { width:40px; height:2px; background:var(--fog); margin-bottom:20px; flex-shrink:0; }
    .pline.done { background:var(--teal); }

    /* BODY — full width */
    .cons-body { width:100%; }
    .cons-card { padding:2rem; width:100%; }
    .cons-card-header { display:flex; gap:1rem; align-items:flex-start; margin-bottom:1.75rem; }
    .cons-icon { width:44px; height:44px; background:var(--teal-pale); border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.3rem; flex-shrink:0; }
    .cons-card-header h2 { font-size:1.15rem; font-weight:700; margin-bottom:.3rem; }
    .cons-card-header p { color:var(--muted); font-size:.875rem; }
    .req { color:var(--rose); }
    .opt { color:var(--muted); font-weight:400; font-size:.8em; }
    .btn-loading { display:flex; align-items:center; gap:.5rem; }

    .urgenta-card { text-align:center; padding:3rem 2rem; border:2px solid #fecaca; }
    .urg-icon { font-size:3rem; margin-bottom:1rem; display:block; }
    .urgenta-card h2 { color:var(--rose); margin-bottom:.75rem; }
    .urgenta-card p { color:var(--ink-soft); margin-bottom:1.5rem; }
    .urg-box { background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:1rem 1.5rem; color:#991b1b; margin-bottom:1.5rem; }
    .urg-box span { font-size:1.1rem; font-weight:800; }

    /* FISA */
    .questions-list { display:flex; flex-direction:column; margin-bottom:1.5rem; }
    .question-item { display:flex; gap:1rem; padding:1rem 0; border-bottom:1px solid #f4f7fb; }
    .question-item:last-of-type { border-bottom:none; }
    .q-num { width:26px; height:26px; border-radius:50%; background:var(--teal-pale); color:var(--teal-dark); font-size:.72rem; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:2px; }
    .q-body { flex:1; }
    .q-text { font-size:.9rem; font-weight:500; margin-bottom:.65rem; }
    .q-input { font-size:.875rem; }
    .radio-group { display:flex; flex-direction:column; gap:.4rem; }
    .radio-opt { display:flex; align-items:center; gap:.55rem; font-size:.875rem; color:var(--ink-soft); cursor:pointer; padding:.35rem .5rem; border-radius:8px; transition:background .15s; }
    .radio-opt:hover { background:var(--surface); }
    .radio-opt input { accent-color:var(--teal); }
    .checkbox-opt { display:flex; align-items:center; gap:.55rem; font-size:.875rem; cursor:pointer; }
    .checkbox-opt input { accent-color:var(--teal); width:16px; height:16px; }

    /* REZULTAT — full width */
    .result-diag {
      display:flex; justify-content:space-between; align-items:center;
      padding:1.75rem 2rem; margin-bottom:1.25rem; gap:2rem; flex-wrap:wrap;
    }
    .rd-left { flex:1; }
    .rd-label { font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.5px; color:var(--muted); margin-bottom:.75rem; }
    .rd-chips { display:flex; flex-wrap:wrap; gap:.6rem; }
    .diag-chip {
      display:inline-flex; align-items:center;
      padding:.38rem 1rem; border-radius:8px;
      font-size:.9rem; font-weight:600;
    }
    .chip-blue { background:#dbeafe; color:#1e40af; }
    .chip-purple { background:#ede9fe; color:#4c1d95; }
    .rd-nivel { display:flex; flex-direction:column; align-items:center; padding:1.25rem 2rem; border-radius:14px; min-width:100px; }
    .nivel-1 { background:#d1fae5; } .nivel-2 { background:#fef3c7; } .nivel-3 { background:#fee2e2; }
    .nivel-label { font-size:.65rem; text-transform:uppercase; letter-spacing:.5px; opacity:.7; margin-bottom:.2rem; }
    .nivel-1 .nivel-label,.nivel-1 .nivel-val { color:#065f46; }
    .nivel-2 .nivel-label,.nivel-2 .nivel-val { color:#78350f; }
    .nivel-3 .nivel-label,.nivel-3 .nivel-val { color:#991b1b; }
    .nivel-val { font-size:1.1rem; font-weight:800; }

    /* SECTIUNE RETETA + PROGRAMARE */
    .result-section { padding:1.75rem 2rem; margin-bottom:1.25rem; }
    .rs-header { display:flex; align-items:center; gap:.85rem; margin-bottom:1.25rem; padding-bottom:1rem; border-bottom:1px solid var(--fog); }
    .rs-icon-wrap { font-size:1.5rem; }
    .rs-header h3 { font-size:1rem; font-weight:700; margin-bottom:.15rem; }
    .rs-header p { font-size:.82rem; color:var(--muted); }
    .text-muted { color:var(--muted); font-size:.875rem; }

    /* MEDICAMENTE — card grid */
    .med-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:1rem; }
    .med-card {
      background:var(--surface); border:1px solid var(--fog);
      border-radius:12px; padding:1.1rem 1.25rem;
    }
    .med-name { font-size:.95rem; font-weight:700; color:var(--ink); margin-bottom:.75rem; padding-bottom:.6rem; border-bottom:1px solid var(--fog); }
    .med-details { display:flex; flex-direction:column; gap:.4rem; }
    .med-row { display:flex; justify-content:space-between; align-items:baseline; gap:.5rem; font-size:.82rem; }
    .med-row.full { flex-direction:column; gap:.2rem; }
    .med-lbl { color:var(--muted); font-size:.75rem; text-transform:uppercase; letter-spacing:.3px; flex-shrink:0; }
    .med-val { color:var(--ink); font-weight:500; text-align:right; }
    .med-row.full .med-val { text-align:left; }

    /* PROGRAMARE */
    .prog-details { display:flex; flex-wrap:wrap; gap:1.5rem 3rem; }
    .prog-det-item { display:flex; flex-direction:column; gap:.25rem; }
    .pd-label { font-size:.72rem; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; }
    .pd-val { font-size:.95rem; font-weight:600; color:var(--ink); }

    /* ACTIUNI FINALE */
    .result-actions { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin-top:.5rem; }

    @media(max-width:768px) {
      .cons-header { flex-direction:column; }
      .progress-steps { align-self:flex-start; }
      .result-diag { flex-direction:column; align-items:flex-start; }
      .rd-nivel { align-self:flex-start; }
      .med-grid { grid-template-columns:1fr; }
    }
  `]
})
export class ConsultatieComponent implements OnInit {
  pas = 1;
  loading = false;
  loadingProfil = true;
  areAbonament = false;
  eroare = '';
  urgenta = false;
  fisa?: FisaGenerataResponse;
  evaluare?: EvaluareResponse;
  simptomeForm: FormGroup;
  fisaForm: FormGroup;
  radio: Record<string, string> = {};

  constructor(private api: ApiService, private fb: FormBuilder, public auth: AuthService) {
    this.simptomeForm = this.fb.group({ simptom1: ['', Validators.required], simptom2: [''], simptom3: [''] });
    this.fisaForm = this.fb.group({});
  }

  ngOnInit(): void {
    const cached = this.api.profilSnapshot;
    if (cached) {
      this.areAbonament = cached?.abonamentStare === 'ACTIV';
      this.loadingProfil = false;
    }
    this.api.getProfil().subscribe({
      next: (p: any) => { this.areAbonament = p?.abonamentStare === 'ACTIV'; this.loadingProfil = false; },
      error: () => { this.loadingProfil = false; }
    });
  }

  getMedicamente(): any[] {
    if (!this.evaluare?.reteta) return [];
    const r = this.evaluare.reteta as any;
    return r.medicamente || r.Medicamente || [];
  }

  startConsultatie(): void {
    this.loading = true; this.eroare = '';
    this.api.startConsultatie(this.simptomeForm.value).subscribe({
      next: res => {
        this.loading = false; this.fisa = res;
        if (res.urgenta) { this.urgenta = true; return; }
        const controls: Record<string, any> = {};
        for (const q of res.intrebari) controls[q.id] = q.tip === 'CHECKBOX' ? [false] : [''];
        this.fisaForm = this.fb.group(controls);
        this.pas = 2;
      },
      error: e => { this.loading = false; this.eroare = e.message || e.error?.mesaj || 'Eroare la generarea fișei.'; }
    });
  }

  setRadio(id: string, val: string): void { this.radio[id] = val; this.fisaForm.patchValue({ [id]: val }); }

  completeazaFisa(): void {
    this.loading = true; this.eroare = '';
    this.api.completeazaFisa(this.fisa!.fisaId, JSON.stringify(this.fisaForm.value)).subscribe({
      next: res => { this.loading = false; this.evaluare = res; this.pas = 3; },
      error: () => { this.loading = false; this.eroare = 'Eroare la evaluare.'; }
    });
  }

  reset(): void {
    this.pas = 1; this.urgenta = false; this.fisa = undefined; this.evaluare = undefined;
    this.eroare = ''; this.radio = {};
    this.simptomeForm.reset(); this.fisaForm = this.fb.group({});
  }
}