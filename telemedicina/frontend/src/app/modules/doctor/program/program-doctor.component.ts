import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

const ZILE = ['', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

@Component({
  selector: 'app-program-doctor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <div class="navbar-brand"><div class="brand-mark">+</div>TeleMedicina</div>
    <div class="navbar-nav">
      <a routerLink="/doctor/agenda" routerLinkActive="active" class="nav-link"><span class="nav-icon">◷</span> Agendă</a>
      <a routerLink="/doctor/consultatii" routerLinkActive="active" class="nav-link"><span class="nav-icon">♥</span> Consultatii</a>
      <a routerLink="/doctor/retete" routerLinkActive="active" class="nav-link"><span class="nav-icon">◉</span> Rețete</a>
      <a routerLink="/doctor/trimiteri" routerLinkActive="active" class="nav-link"><span class="nav-icon">↗</span> Trimiteri</a>
      <a routerLink="/doctor/program" routerLinkActive="active" class="nav-link active"><span class="nav-icon">📅</span> Program</a>
    </div>
    <div class="navbar-end">
      <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">
    <div class="page-header-row">
      <div>
        <h1>Programul meu săptămânal</h1>
        <p>Setați orele de disponibilitate pentru fiecare zi a săptămânii</p>
      </div>
      <button class="btn btn-primary" (click)="showForm = !showForm">
        {{ showForm ? 'Anulează' : '+ Adaugă tură' }}
      </button>
    </div>

    <div *ngIf="successMsg" class="alert alert-success">{{ successMsg }}</div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

    <!-- Formular adaugare tura -->
    <div *ngIf="showForm" class="card form-card">
      <h3>{{ editId ? 'Editează tura' : 'Adaugă tură nouă' }}</h3>
      <form [formGroup]="form" (ngSubmit)="salveaza()">
        <div class="form-row">
          <div class="form-group">
            <label>Ziua săptămânii *</label>
            <select formControlName="ziSaptamana" [class.invalid]="invalid('ziSaptamana')">
              <option value="">— Selectați ziua —</option>
              <option *ngFor="let z of zileList; let i = index" [value]="i+1">{{ z }}</option>
            </select>
            <span *ngIf="invalid('ziSaptamana')" class="err">Selectați ziua</span>
          </div>
          <div class="form-group">
            <label>Tura</label>
            <select formControlName="tura">
              <option value="ZI">Zi</option>
              <option value="NOAPTE">Noapte</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Ora start *</label>
            <input type="number" formControlName="oraStart" min="0" max="23" step="0.5"
                   placeholder="ex: 8 (= 08:00)" [class.invalid]="invalid('oraStart')"/>
            <span *ngIf="invalid('oraStart')" class="err">Ora invalidă (0–23)</span>
          </div>
          <div class="form-group">
            <label>Ora sfârșit *</label>
            <input type="number" formControlName="oraSfarsit" min="0.5" max="24" step="0.5"
                   placeholder="ex: 16 (= 16:00)" [class.invalid]="invalid('oraSfarsit')"/>
            <span *ngIf="invalid('oraSfarsit')" class="err">Ora invalidă (0.5–24)</span>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-outline" (click)="anuleaza()">Anulează</button>
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || saving">
            {{ saving ? 'Salvez...' : editId ? 'Salvează modificările' : 'Adaugă tura' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Program vizualizare pe zile -->
    <div *ngIf="isLoading" class="loading-center">
      <div class="spinner"></div><span>Se încarcă programul...</span>
    </div>

    <div *ngIf="!isLoading && program.length === 0 && !showForm" class="card empty-state">
      <div class="empty-icon">📅</div>
      <h3>Niciun program setat</h3>
      <p>Adaugați ture pentru a vă seta disponibilitatea săptămânală.</p>
      <button class="btn btn-primary" (click)="showForm = true">+ Adaugă prima tură</button>
    </div>

    <div *ngIf="!isLoading && program.length > 0" class="program-grid">
      <div *ngFor="let zi of [1,2,3,4,5,6,7]" class="zi-card card">
        <div class="zi-header">{{ numeZi(zi) }}</div>
        <div *ngIf="ture(zi).length === 0" class="zi-liber">Liber</div>
        <div *ngFor="let t of ture(zi)" class="tura-item">
          <div class="tura-ora">{{ formatOra(t.oraStart) }} – {{ formatOra(t.oraSfarsit) }}</div>
          <div class="tura-meta">
            <span class="badge" [class.badge-blue]="t.tura === 'ZI'" [class.badge-amber]="t.tura === 'NOAPTE'">
              {{ t.tura }}
            </span>
            <span class="tura-durata">{{ durata(t.oraStart, t.oraSfarsit) }}h</span>
          </div>
          <div class="tura-actions">
            <button class="btn-icon" (click)="editeaza(t)" title="Editează">✏️</button>
            <button class="btn-icon btn-icon-del" (click)="sterge(t.programId)" title="Șterge">🗑</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .page-header-row { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.5rem; }
    .page-header-row h1 { font-size: 1.7rem; font-weight: 800; }
    .page-header-row p { color: var(--muted); font-size: .9rem; margin-top: .25rem; }
    .form-card { padding: 1.5rem; margin-bottom: 1.5rem; }
    .form-card h3 { font-size: 1.1rem; margin-bottom: 1.2rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem; }
    .form-group { display: flex; flex-direction: column; gap: .35rem; }
    .form-group label { font-size: .82rem; font-weight: 600; color: var(--ink-soft); }
    .form-group input.invalid, .form-group select.invalid { border-color: var(--rose); }
    .err { color: var(--rose); font-size: .78rem; }
    .form-actions { display: flex; gap: .75rem; justify-content: flex-end; margin-top: 1rem; }
    .program-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px,1fr)); gap: 1rem; }
    .zi-card { padding: 1rem; }
    .zi-header { font-weight: 700; font-size: .88rem; margin-bottom: .75rem; color: var(--ink); padding-bottom: .5rem; border-bottom: 1px solid var(--fog); }
    .zi-liber { color: var(--muted); font-size: .82rem; font-style: italic; }
    .tura-item { padding: .6rem 0; border-bottom: 1px solid var(--fog); }
    .tura-item:last-child { border-bottom: none; }
    .tura-ora { font-weight: 700; font-size: .92rem; color: var(--teal-dark); margin-bottom: .3rem; }
    .tura-meta { display: flex; align-items: center; gap: .5rem; margin-bottom: .4rem; }
    .tura-durata { font-size: .78rem; color: var(--muted); }
    .tura-actions { display: flex; gap: .25rem; }
    .btn-icon { background: none; border: none; cursor: pointer; padding: .2rem .35rem; border-radius: 6px; font-size: .85rem; transition: background .15s; }
    .btn-icon:hover { background: var(--fog); }
    .btn-icon-del:hover { background: rgba(240,66,99,.1); }
    .badge-blue { background: rgba(59,130,246,.1); color: #1d4ed8; }
    .badge-amber { background: rgba(245,158,11,.15); color: #b45309; }
    .empty-state { text-align: center; padding: 3.5rem; }
    .empty-icon { font-size: 3rem; margin-bottom: 1rem; }
    .loading-center { display: flex; align-items: center; gap: 1rem; padding: 3rem; color: var(--muted); }
    .spinner { width: 24px; height: 24px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alert { padding: .85rem 1.1rem; border-radius: 10px; margin-bottom: 1.25rem; font-size: .9rem; }
    .alert-error { background: rgba(240,66,99,.08); color: #be123c; border: 1px solid rgba(240,66,99,.2); }
    .alert-success { background: rgba(16,201,126,.08); color: #065f46; border: 1px solid rgba(16,201,126,.2); }
    .card { background: var(--white); border-radius: 14px; box-shadow: var(--s1); border: 1px solid var(--fog); }
    .btn { padding: .6rem 1.2rem; border-radius: 10px; font-size: .88rem; cursor: pointer; border: none; font-weight: 600; }
    .btn-primary { background: var(--teal); color: var(--ink); }
    .btn-primary:hover { background: var(--teal-dark); }
    .btn-primary:disabled { opacity: .5; cursor: not-allowed; }
    .btn-outline { background: transparent; border: 1.5px solid var(--fog); color: var(--ink-soft); }
    .btn-outline:hover { border-color: var(--teal); color: var(--teal); }
  `]
})
export class ProgramDoctorComponent implements OnInit {
  program: any[] = [];
  isLoading = true;
  showForm = false;
  saving = false;
  editId: string | null = null;
  successMsg = '';
  errorMsg = '';
  form: FormGroup;
  zileList = ZILE.slice(1);

  constructor(public auth: AuthService, private api: ApiService, private fb: FormBuilder) {
    this.form = this.fb.group({
      ziSaptamana: ['', [Validators.required, Validators.min(1), Validators.max(7)]],
      oraStart: ['', [Validators.required, Validators.min(0), Validators.max(23)]],
      oraSfarsit: ['', [Validators.required, Validators.min(0.5), Validators.max(24)]],
      tura: ['ZI']
    });
  }

  ngOnInit() { this.load(); }

  load() {
    this.isLoading = true;
    this.api.getProgramDoctor().subscribe({
      next: data => { this.program = data; this.isLoading = false; },
      error: err => { this.errorMsg = err.message; this.isLoading = false; }
    });
  }

  ture(zi: number): any[] { return this.program.filter(t => t.ziSaptamana == zi); }
  numeZi(zi: number): string { return ZILE[zi]; }

  formatOra(ora: number): string {
    const h = Math.floor(ora);
    const m = (ora % 1) * 60;
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  }

  durata(start: number, sfarsit: number): string {
    return (sfarsit - start).toFixed(1).replace('.0', '');
  }

  invalid(f: string): boolean {
    const c = this.form.get(f);
    return !!(c?.invalid && c?.touched);
  }

  editeaza(t: any) {
    this.editId = t.programId;
    this.form.patchValue({ ziSaptamana: t.ziSaptamana, oraStart: t.oraStart, oraSfarsit: t.oraSfarsit, tura: t.tura });
    this.showForm = true;
    this.errorMsg = '';
  }

  anuleaza() {
    this.editId = null;
    this.showForm = false;
    this.form.reset({ tura: 'ZI' });
    this.errorMsg = '';
  }

  salveaza() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving = true;
    this.errorMsg = '';
    const body = this.form.value;

    const obs = this.editId
      ? this.api.updateTuraProgram(this.editId, body)
      : this.api.adaugaTuraProgram(body);

    obs.subscribe({
      next: () => {
        this.successMsg = this.editId ? 'Tură actualizată.' : 'Tură adăugată.';
        this.saving = false;
        this.anuleaza();
        this.load();
        setTimeout(() => this.successMsg = '', 3000);
      },
      error: err => { this.errorMsg = err.message; this.saving = false; }
    });
  }

  sterge(id: string) {
    if (!confirm('Sigur doriți să ștergeți această tură?')) return;
    this.api.deleteTuraProgram(id).subscribe({
      next: () => { this.successMsg = 'Tură ștearsă.'; this.load(); setTimeout(() => this.successMsg = '', 3000); },
      error: err => { this.errorMsg = err.message; }
    });
  }
}
