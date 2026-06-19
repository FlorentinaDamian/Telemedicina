
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, Routes, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/core';
import { AuthService } from '../../core/services/core';
import {
  PacientProfil, AfectiuneCronica, FisaGenerataResponse,
  EvaluareResponse, Intrebare
} from '../../core/models/models';

@Component({
  selector: 'app-pacient-dashboard',
  template: `
<div class="layout">
  <nav class="sidebar">
    <h2>Telemedicina</h2>
    <ul>
      <li><a routerLink="/pacient/dashboard" routerLinkActive="active">Acasa</a></li>
      <li><a routerLink="/pacient/consultatie" routerLinkActive="active">Consultatie noua</a></li>
      <li><a routerLink="/pacient/programari" routerLinkActive="active">Programarile mele</a></li>
      <li><a routerLink="/pacient/abonament" routerLinkActive="active">Abonament</a></li>
      <li><a (click)="logout()" class="logout">Iesire</a></li>
    </ul>
  </nav>
  <main class="content">
    <div *ngIf="profil" class="profil-card">
      <h1>Buna ziua, {{ profil.prenume }} {{ profil.nume }}</h1>
      <div class="info-grid">
        <div class="info-item">
          <span class="label">Varsta</span>
          <span class="val">{{ profil.varsta }} ani</span>
        </div>
        <div class="info-item">
          <span class="label">Abonament</span>
          <span class="val badge" [class.activ]="profil.abonamentStare === 'ACTIV'"
                [class.inactiv]="profil.abonamentStare !== 'ACTIV'">
            {{ profil.abonamentStare || 'Fara abonament' }}
          </span>
        </div>
        <div class="info-item" *ngIf="profil.abonamentExpira">
          <span class="label">Expira</span>
          <span class="val">{{ profil.abonamentExpira | date:'dd.MM.yyyy' }}</span>
        </div>
        <div class="info-item" *ngIf="profil.esteCopil">
          <span class="label">Tutore</span>
          <span class="val">{{ profil.tutorePrenume }} {{ profil.tutoreNume }}</span>
        </div>
      </div>

      <div *ngIf="profil.abonamentStare !== 'ACTIV'" class="alert alert-warn">
        Nu aveti un abonament activ. <a routerLink="/pacient/abonament">Achizitionati un abonament</a> pentru a accesa consultatiile.
      </div>
    </div>

    <div class="sectiune">
      <h2>Afectiuni cronice cunoscute</h2>
      <div *ngIf="afectiuni.length === 0" class="empty">Nicio afectiune inregistrata</div>
      <div class="afectiune-list">
        <div *ngFor="let a of afectiuni" class="afectiune-card">
          <strong>{{ a.denumire }}</strong>
          <span class="categorie">{{ a.categorie }}</span>
          <small *ngIf="a.observatii">{{ a.observatii }}</small>
        </div>
      </div>
      <button class="btn-sec" (click)="showAddAfectiune = !showAddAfectiune">+ Adauga afectiune</button>
      <form *ngIf="showAddAfectiune" [formGroup]="afectiuneForm" (ngSubmit)="adaugaAfectiune()" class="mini-form">
        <input formControlName="denumire" placeholder="Denumire afectiune">
        <select formControlName="categorie">
          <option value="DIABET">Diabet</option>
          <option value="HIPERTENSIUNE">Hipertensiune</option>
          <option value="ALERGIE">Alergie</option>
          <option value="DIGESTIV">Afectiune digestiva</option>
          <option value="CARDIAC">Afectiune cardiaca</option>
          <option value="RESPIRATOR">Afectiune respiratorie</option>
          <option value="ALT">Alta</option>
        </select>
        <input formControlName="observatii" placeholder="Observatii (optional)">
        <button type="submit">Salveaza</button>
      </form>
    </div>

    <div class="sectiune">
      <h2>Ultimele consultatii</h2>
      <div *ngIf="istoric.length === 0" class="empty">Nu exista consultatii inregistrate</div>
      <div *ngFor="let item of istoric.slice(0,5)" class="istoric-item">
        <span class="tip-badge">{{ item.tipIntrare }}</span>
        <span>{{ item.inregistratLa | date:'dd.MM.yyyy HH:mm' }}</span>
        <span *ngIf="item.diagnosticConfirmat || item.diagnosticProvizoriu1">
          - {{ item.diagnosticConfirmat || item.diagnosticProvizoriu1 }}
        </span>
      </div>
    </div>
  </main>
</div>`,
  styles: [`
.layout { display:grid; grid-template-columns:220px 1fr; min-height:100vh; }
.sidebar { background:#1a1f36; color:#fff; padding:1.5rem 1rem; }
.sidebar h2 { font-size:1.1rem; color:#60a5fa; margin-bottom:2rem; }
.sidebar ul { list-style:none; padding:0; margin:0; }
.sidebar li { margin-bottom:.25rem; }
.sidebar a { display:block; padding:.5rem .75rem; border-radius:8px; color:#cbd5e1; text-decoration:none; cursor:pointer; }
.sidebar a.active, .sidebar a:hover { background:#2d3748; color:#fff; }
.sidebar a.logout { color:#f87171; }
.content { padding:2rem; background:#f8fafc; }
.profil-card { background:#fff; border-radius:12px; padding:1.5rem; margin-bottom:1.5rem; box-shadow:0 1px 4px rgba(0,0,0,.06); }
h1 { font-size:1.4rem; margin:0 0 1rem; color:#111827; }
.info-grid { display:flex; gap:1.5rem; flex-wrap:wrap; }
.info-item { display:flex; flex-direction:column; gap:2px; }
.label { font-size:.75rem; color:#6b7280; text-transform:uppercase; letter-spacing:.5px; }
.val { font-size:1rem; color:#111827; font-weight:500; }
.badge { padding:.2rem .6rem; border-radius:999px; font-size:.8rem; }
.activ { background:#d1fae5; color:#065f46; }
.inactiv { background:#fee2e2; color:#991b1b; }
.alert-warn { margin-top:1rem; padding:.75rem 1rem; background:#fef3c7; border:1px solid #f59e0b; border-radius:8px; color:#92400e; font-size:.9rem; }
.alert-warn a { color:#b45309; }
.sectiune { background:#fff; border-radius:12px; padding:1.5rem; margin-bottom:1.5rem; box-shadow:0 1px 4px rgba(0,0,0,.06); }
.sectiune h2 { font-size:1.1rem; margin:0 0 1rem; color:#374151; }
.afectiune-list { display:flex; flex-wrap:wrap; gap:.75rem; margin-bottom:1rem; }
.afectiune-card { background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:.75rem 1rem; display:flex; flex-direction:column; gap:2px; }
.afectiune-card strong { color:#0c4a6e; }
.categorie { font-size:.75rem; color:#0369a1; text-transform:uppercase; }
.btn-sec { padding:.4rem .8rem; border:1px solid #d1d5db; border-radius:8px; background:#fff; cursor:pointer; font-size:.85rem; }
.mini-form { display:flex; flex-wrap:wrap; gap:.5rem; margin-top:.75rem; }
.mini-form input, .mini-form select { padding:.4rem .7rem; border:1px solid #d1d5db; border-radius:6px; font-size:.9rem; }
.mini-form button { padding:.4rem .8rem; background:#1a56db; color:#fff; border:none; border-radius:6px; cursor:pointer; }
.empty { color:#9ca3af; font-size:.9rem; }
.istoric-item { display:flex; gap:.75rem; align-items:center; padding:.5rem 0; border-bottom:1px solid #f3f4f6; font-size:.9rem; }
.tip-badge { background:#e0e7ff; color:#3730a3; border-radius:4px; padding:.1rem .4rem; font-size:.75rem; white-space:nowrap; }
  `]
})
class DashboardComponent implements OnInit {
  profil?: PacientProfil;
  afectiuni: AfectiuneCronica[] = [];
  istoric: any[] = [];
  showAddAfectiune = false;
  afectiuneForm: FormGroup;

  constructor(private api: ApiService, private auth: AuthService, private fb: FormBuilder) {
    this.afectiuneForm = this.fb.group({
      denumire: ['', Validators.required],
      categorie: ['ALT'],
      observatii: ['']
    });
  }

  ngOnInit(): void {
    this.api.getProfil().subscribe(p => this.profil = p);
    this.api.getAfectiuni().subscribe(a => this.afectiuni = a);
    this.api.getIstoric().subscribe(i => this.istoric = i);
  }

  adaugaAfectiune(): void {
    this.api.adaugaAfectiune(this.afectiuneForm.value).subscribe(() => {
      this.showAddAfectiune = false;
      this.api.getAfectiuni().subscribe(a => this.afectiuni = a);
    });
  }

  logout(): void { this.auth.logout(); }
}

@Component({
  selector: 'app-consultatie',
  template: `
<div class="layout">
  <nav class="sidebar">
    <h2>Telemedicina</h2>
    <ul>
      <li><a routerLink="/pacient/dashboard">Acasa</a></li>
      <li><a routerLink="/pacient/consultatie" class="active">Consultatie noua</a></li>
      <li><a routerLink="/pacient/programari">Programarile mele</a></li>
      <li><a routerLink="/pacient/abonament">Abonament</a></li>
    </ul>
  </nav>
  <main class="content">
    <!-- Pasul 1: Simptome -->
    <div *ngIf="pas === 1" class="card">
      <h2>Pasul 1 — Introduceti simptomele</h2>
      <p class="hint">Introduceti pana la 3 simptome principale. Sistemul va genera automat o fisa de evaluare.</p>
      <form [formGroup]="simptomeForm" (ngSubmit)="onStartConsultatie()">
        <div class="field">
          <label>Simptom principal *</label>
          <input formControlName="simptom1" placeholder="ex: febra, durere de cap, varsaturi">
        </div>
        <div class="field">
          <label>Al doilea simptom (optional)</label>
          <input formControlName="simptom2" placeholder="ex: dureri abdominale">
        </div>
        <div class="field">
          <label>Al treilea simptom (optional)</label>
          <input formControlName="simptom3" placeholder="ex: tuse">
        </div>
        <div class="err" *ngIf="eroare">{{ eroare }}</div>
        <button type="submit" [disabled]="simptomeForm.invalid || loading">
          {{ loading ? 'Se genereaza fisa...' : 'Genereaza fisa medicala' }}
        </button>
      </form>
    </div>

    <!-- Urgenta -->
    <div *ngIf="urgenta" class="card urgenta-card">
      <h2>⚠ Situatie de urgenta detectata</h2>
      <p>Pe baza simptomelor declarate, sistemul a identificat posibilitatea unei urgente medicale.</p>
      <p><strong>Va rugam sa va prezentati imediat la cel mai apropiat serviciu de urgente (UPU) sau sa sunati la 112.</strong></p>
    </div>

    <!-- Pasul 2: Fisa dinamica -->
    <div *ngIf="pas === 2 && !urgenta && fisaGenerata" class="card">
      <h2>Pasul 2 — Completati fisa medicala</h2>
      <p class="hint">Raspundeti la urmatoarele intrebari pentru a permite evaluarea simptomelor dumneavoastra.</p>
      <form [formGroup]="fisaForm" (ngSubmit)="onCompleteazaFisa()">
        <div *ngFor="let intrebare of fisaGenerata.intrebari" class="intrebare-block">

          <!-- TEXT LIBER -->
          <div *ngIf="intrebare.tip === 'TEXT_LIBER'" class="field">
            <label>{{ intrebare.text }}<span *ngIf="intrebare.obligatoriu" class="req">*</span></label>
            <input [formControlName]="intrebare.id" type="text">
          </div>

          <!-- GRILA -->
          <div *ngIf="intrebare.tip === 'GRILA'" class="field">
            <label>{{ intrebare.text }}<span *ngIf="intrebare.obligatoriu" class="req">*</span></label>
            <div class="grila-options">
              <label *ngFor="let opt of intrebare.optiuni" class="radio-option">
                <input type="radio" [name]="intrebare.id" [value]="opt"
                       (change)="setGrila(intrebare.id, opt)"
                       [checked]="getRaspuns(intrebare.id) === opt">
                {{ opt }}
              </label>
            </div>
          </div>

          <!-- CHECKBOX -->
          <div *ngIf="intrebare.tip === 'CHECKBOX'" class="field checkbox-field">
            <label class="checkbox-label">
              <input type="checkbox" [formControlName]="intrebare.id">
              {{ intrebare.text }}
            </label>
          </div>
        </div>

        <div class="err" *ngIf="eroare">{{ eroare }}</div>
        <button type="submit" [disabled]="loading">
          {{ loading ? 'Se evalueaza...' : 'Trimite fisa' }}
        </button>
      </form>
    </div>

    <!-- Pasul 3: Rezultat -->
    <div *ngIf="pas === 3 && evaluare" class="card">
      <h2>Pasul 3 — Rezultatul evaluarii</h2>
      <div class="diagnostic-box">
        <h3>Diagnostic provizoriu</h3>
        <p class="diag1">{{ evaluare.diagnostic1 }}</p>
        <p class="diag2" *ngIf="evaluare.diagnostic2">{{ evaluare.diagnostic2 }}</p>
        <div class="nivel nivel-{{ evaluare.nivelComplexitate }}">
          Nivel complexitate: {{ nivelLabel(evaluare.nivelComplexitate) }}
        </div>
      </div>

      <!-- Reteta automata -->
      <div *ngIf="evaluare.reteta" class="reteta-box">
        <h3>Reteta automata generata</h3>
        <p>Pe baza simptomelor, a fost generata automat o reteta cu medicamente uzuale:</p>
        <table>
          <thead><tr><th>Medicament</th><th>Doza</th><th>Frecventa</th><th>Durata</th></tr></thead>
          <tbody>
            <tr *ngFor="let med of evaluare.reteta.medicamente">
              <td>{{ med.denumire }}</td>
              <td>{{ med.doza }}</td>
              <td>{{ med.frecventa }}</td>
              <td>{{ med.durataZile }} zile</td>
            </tr>
          </tbody>
        </table>
        <small class="obs">Aceasta reteta nu contine antibiotice si este disponibila la orice farmacie fara prescriptie medicala separata.</small>
      </div>

      <!-- Programare -->
      <div *ngIf="evaluare.programare" class="programare-box">
        <h3>Programare creata automat</h3>
        <p>Cazul dumneavoastra necesita consultatie cu un medic. Ati fost programat:</p>
        <div class="prog-detalii">
          <div><strong>Doctor:</strong> {{ evaluare.programare.doctorNume }}</div>
          <div><strong>Data si ora:</strong> {{ evaluare.programare.dataOraStart | date:'dd.MM.yyyy HH:mm' }}</div>
          <div><strong>Durata estimata:</strong> {{ evaluare.programare.durataMinute }} minute</div>
        </div>
      </div>

      <button class="btn-sec" routerLink="/pacient/dashboard">Inapoi la dashboard</button>
    </div>
  </main>
</div>`,
  styles: [`
.layout { display:grid; grid-template-columns:220px 1fr; min-height:100vh; }
.sidebar { background:#1a1f36; color:#fff; padding:1.5rem 1rem; }
.sidebar h2 { font-size:1.1rem; color:#60a5fa; margin-bottom:2rem; }
.sidebar ul { list-style:none; padding:0; }
.sidebar a { display:block; padding:.5rem .75rem; border-radius:8px; color:#cbd5e1; text-decoration:none; cursor:pointer; }
.sidebar a.active, .sidebar a:hover { background:#2d3748; color:#fff; }
.content { padding:2rem; background:#f8fafc; }
.card { background:#fff; border-radius:12px; padding:2rem; max-width:680px; box-shadow:0 1px 4px rgba(0,0,0,.06); }
h2 { margin:0 0 .5rem; color:#111827; }
.hint { color:#6b7280; font-size:.9rem; margin-bottom:1.5rem; }
.field { display:flex; flex-direction:column; gap:4px; margin-bottom:1.25rem; }
label { font-size:.85rem; color:#374151; font-weight:500; }
input[type=text], input[type=date] { padding:.6rem .8rem; border:1px solid #d1d5db; border-radius:8px; font-size:1rem; }
button { padding:.7rem 1.5rem; background:#1a56db; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:1rem; }
button:disabled { opacity:.6; }
.btn-sec { background:#f3f4f6; color:#374151; margin-top:1rem; border:1px solid #d1d5db; }
.err { color:#dc2626; font-size:.85rem; margin-bottom:.75rem; }
.req { color:#dc2626; margin-left:2px; }
.intrebare-block { border-bottom:1px solid #f3f4f6; padding-bottom:1rem; margin-bottom:1rem; }
.grila-options { display:flex; flex-direction:column; gap:.4rem; margin-top:.4rem; }
.radio-option { display:flex; align-items:center; gap:.5rem; cursor:pointer; font-size:.9rem; color:#374151; }
.radio-option input { accent-color:#1a56db; }
.checkbox-field label { display:flex; align-items:center; gap:.5rem; cursor:pointer; font-weight:400; }
.checkbox-field input { accent-color:#1a56db; width:16px; height:16px; }
.urgenta-card { border:2px solid #dc2626; }
.urgenta-card h2 { color:#dc2626; }
.diagnostic-box { background:#f0f9ff; border-radius:8px; padding:1.25rem; margin-bottom:1.25rem; }
.diag1 { font-size:1.1rem; font-weight:500; color:#0c4a6e; }
.diag2 { color:#075985; }
.nivel { display:inline-block; margin-top:.5rem; padding:.2rem .6rem; border-radius:4px; font-size:.8rem; font-weight:500; }
.nivel-1 { background:#d1fae5; color:#065f46; }
.nivel-2 { background:#fef3c7; color:#92400e; }
.nivel-3 { background:#fee2e2; color:#991b1b; }
.reteta-box { background:#f0fff4; border:1px solid #a7f3d0; border-radius:8px; padding:1.25rem; margin-bottom:1rem; }
.reteta-box h3 { margin:0 0 .75rem; color:#065f46; }
table { width:100%; border-collapse:collapse; font-size:.9rem; }
th { text-align:left; padding:.4rem; border-bottom:1px solid #d1d5db; color:#6b7280; font-weight:500; }
td { padding:.4rem; border-bottom:1px solid #f3f4f6; }
.obs { color:#059669; font-size:.8rem; }
.programare-box { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; padding:1.25rem; }
.programare-box h3 { margin:0 0 .75rem; color:#1e40af; }
.prog-detalii { display:flex; flex-direction:column; gap:.4rem; font-size:.9rem; }
  `]
})
class ConsultatieComponent implements OnInit {
  pas = 1;
  loading = false;
  eroare = '';
  urgenta = false;
  fisaGenerata?: FisaGenerataResponse;
  evaluare?: EvaluareResponse;
  simptomeForm: FormGroup;
  fisaForm: FormGroup;
  private grilValues: Record<string, string> = {};

  constructor(private api: ApiService, private fb: FormBuilder) {
    this.simptomeForm = this.fb.group({ simptom1: ['', Validators.required], simptom2: [''], simptom3: [''] });
    this.fisaForm = this.fb.group({});
  }

  ngOnInit(): void {}

  onStartConsultatie(): void {
    this.loading = true; this.eroare = '';
    this.api.startConsultatie(this.simptomeForm.value).subscribe({
      next: (res) => {
        this.loading = false;
        this.fisaGenerata = res;
        if (res.urgenta) { this.urgenta = true; return; }
        const controls: Record<string, any> = {};
        for (const i of res.intrebari) {
          if (i.tip === 'CHECKBOX') controls[i.id] = [false];
          else controls[i.id] = i.obligatoriu ? ['', Validators.required] : [''];
        }
        this.fisaForm = this.fb.group(controls);
        this.pas = 2;
      },
      error: (e) => { this.loading = false; this.eroare = e.error?.mesaj || 'Eroare la generarea fisei.'; }
    });
  }

  setGrila(id: string, val: string): void { this.grilValues[id] = val; this.fisaForm.patchValue({ [id]: val }); }
  getRaspuns(id: string): string { return this.grilValues[id] || ''; }

  onCompleteazaFisa(): void {
    this.loading = true; this.eroare = '';
    const raspunsuriJson = JSON.stringify(this.fisaForm.value);
    this.api.completeazaFisa(this.fisaGenerata!.fisaId, raspunsuriJson).subscribe({
      next: (res) => { this.loading = false; this.evaluare = res; this.pas = 3; },
      error: () => { this.loading = false; this.eroare = 'Eroare la evaluarea fisei.'; }
    });
  }

  nivelLabel(nivel: number): string {
    return { 1: 'Simplu', 2: 'Mediu', 3: 'Complex' }[nivel] || '';
  }
}

@Component({
  selector: 'app-abonament',
  template: `
<div class="layout">
  <nav class="sidebar">
    <h2>Telemedicina</h2>
    <ul>
      <li><a routerLink="/pacient/dashboard">Acasa</a></li>
      <li><a routerLink="/pacient/abonament" class="active">Abonament</a></li>
    </ul>
  </nav>
  <main class="content">
    <h2>Gestionare abonament</h2>
    <div class="cards-abonament">
      <div class="abo-card" [class.selected]="tipSelectat === 'LUNAR'" (click)="tipSelectat = 'LUNAR'">
        <h3>Lunar</h3>
        <div class="pret">49,99 RON / luna</div>
        <ul><li>Acces nelimitat consultatii</li><li>Generare fise automate</li><li>Retete automate</li></ul>
      </div>
      <div class="abo-card" [class.selected]="tipSelectat === 'ANUAL'" (click)="tipSelectat = 'ANUAL'">
        <h3>Anual</h3>
        <div class="pret">399,99 RON / an</div>
        <div class="economii">Economisesti 200 RON/an</div>
        <ul><li>Acces nelimitat consultatii</li><li>Generare fise automate</li><li>Retete automate</li><li>Prioritate programari</li></ul>
      </div>
    </div>
    <button (click)="cumpara()" [disabled]="!tipSelectat || loading">
      {{ loading ? 'Se proceseaza...' : 'Activeaza abonament' }}
    </button>
    <div class="success" *ngIf="succes">Abonament activat cu succes!</div>
    <div class="err" *ngIf="eroare">{{ eroare }}</div>
  </main>
</div>`,
  styles: [`
.layout { display:grid; grid-template-columns:220px 1fr; min-height:100vh; }
.sidebar { background:#1a1f36; color:#fff; padding:1.5rem 1rem; }
.sidebar h2 { font-size:1.1rem; color:#60a5fa; margin-bottom:2rem; }
.sidebar ul { list-style:none; padding:0; }
.sidebar a { display:block; padding:.5rem .75rem; border-radius:8px; color:#cbd5e1; text-decoration:none; }
.sidebar a.active { background:#2d3748; color:#fff; }
.content { padding:2rem; background:#f8fafc; }
h2 { color:#111827; margin-bottom:1.5rem; }
.cards-abonament { display:flex; gap:1.5rem; margin-bottom:1.5rem; }
.abo-card { background:#fff; border:2px solid #e5e7eb; border-radius:12px; padding:1.5rem; cursor:pointer; flex:1; max-width:280px; }
.abo-card.selected { border-color:#1a56db; background:#eff6ff; }
.abo-card h3 { margin:0 0 .5rem; }
.pret { font-size:1.2rem; font-weight:500; color:#1a56db; margin-bottom:.75rem; }
.economii { font-size:.8rem; color:#059669; margin-bottom:.75rem; }
.abo-card ul { padding-left:1.2rem; color:#374151; font-size:.9rem; }
button { padding:.7rem 1.5rem; background:#1a56db; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:1rem; }
button:disabled { opacity:.6; }
.success { color:#059669; margin-top:1rem; }
.err { color:#dc2626; margin-top:1rem; }
  `]
})
class AbonamentComponent {
  tipSelectat: string = '';
  loading = false; succes = false; eroare = '';
  constructor(private api: ApiService) {}
  cumpara(): void {
    this.loading = true;
    this.api.cumparaAbonament(this.tipSelectat).subscribe({
      next: () => { this.loading = false; this.succes = true; },
      error: () => { this.loading = false; this.eroare = 'Eroare la procesarea platii.'; }
    });
  }
}

const routes: Routes = [
  { path: 'dashboard', component: DashboardComponent },
  { path: 'consultatie', component: ConsultatieComponent },
  { path: 'abonament', component: AbonamentComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [DashboardComponent, ConsultatieComponent, AbonamentComponent],
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes)]
})
export class PacientModule {}
