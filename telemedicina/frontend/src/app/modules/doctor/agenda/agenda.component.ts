import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { AgendaItem } from '../../../core/models/models';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, RouterLinkActive],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <div class="navbar-brand">
      <div class="brand-mark">+</div>TeleMedicina
    </div>
    <div class="navbar-nav">
      <a routerLink="/doctor/agenda" routerLinkActive="active" class="nav-link"><span class="nav-icon">◷</span> Agendă</a>
      <a routerLink="/doctor/consultatii" routerLinkActive="active" class="nav-link"><span class="nav-icon">♥</span> Consultatii</a>
      <a routerLink="/doctor/pacienti" routerLinkActive="active" class="nav-link"><span class="nav-icon">👥</span> Pacienții mei</a>
      <a routerLink="/doctor/retete" routerLinkActive="active" class="nav-link"><span class="nav-icon">◉</span> Rețete</a>
      <a routerLink="/doctor/trimiteri" routerLinkActive="active" class="nav-link"><span class="nav-icon">↗</span> Trimiteri</a>
      <a routerLink="/doctor/program" routerLinkActive="active" class="nav-link"><span class="nav-icon">📅</span> Program</a>
    </div>
    <div class="navbar-end">
      <div class="nav-meta">
        <span class="nav-name">Portal Medic</span>
        <span class="nav-role">Doctor</span>
      </div>
      <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">
    <div class="page-header">
      <h1>Agenda — {{ azi | date:'EEEE, d MMMM' }}</h1>
      <p>{{ agenda.length }} programări confirmate astăzi</p>
    </div>

    <div *ngIf="agenda.length === 0" class="card empty" style="padding:3.5rem">
      <span class="empty-icon">🗓</span>
      <h3>Nicio programare astăzi</h3>
      <p>Toate programările dumneavoastră apar aici.</p>
    </div>

    <div class="agenda-list">
      <div *ngFor="let item of agenda" class="agenda-card card"
           [class.c2]="item.nivelComplexitate===2"
           [class.c3]="item.nivelComplexitate===3">
        <div class="ac-time">
          <div class="ac-ora mono">{{ item.dataOraStart | date:'HH:mm' }}</div>
          <div class="ac-dur">{{ item.durataMinute }}min</div>
        </div>
        <div class="ac-body">
          <div class="ac-top">
            <strong>{{ item.pacientNume }}</strong>
            <span class="ac-age">{{ item.varsta }} ani</span>
            <span class="badge badge-purple" *ngIf="item.esteCopil">Copil</span>
            <span class="badge" [class.badge-green]="item.nivelComplexitate===1" [class.badge-amber]="item.nivelComplexitate===2" [class.badge-red]="item.nivelComplexitate===3">
              {{ item.nivelComplexitate===1?'Simplu':item.nivelComplexitate===2?'Mediu':'Complex' }}
            </span>
          </div>
          <div class="ac-simptome">
            {{ item.simptom1 }}<span *ngIf="item.simptom2"> · {{ item.simptom2 }}</span><span *ngIf="item.simptom3"> · {{ item.simptom3 }}</span>
          </div>
          <div *ngIf="item.diagnosticProvizoriu1" class="ac-diag">
            <span class="ac-diag-lbl">Provizoriu:</span> {{ item.diagnosticProvizoriu1 }}
          </div>
        </div>
        <button class="btn btn-primary" (click)="deschide(item)">Deschide →</button>
      </div>
    </div>
  </div>

  <!-- MODAL -->
  <div class="overlay" *ngIf="activ" (click)="activ=null">
    <div class="modal" (click)="$event.stopPropagation()">
      <div class="modal-head">
        <div>
          <h3>{{ activ.pacientNume }}</h3>
          <p>{{ activ.varsta }} ani · {{ activ.simptom1 }}</p>
        </div>
        <button class="modal-close" (click)="activ=null">✕</button>
      </div>

      <div class="fisa-box" *ngIf="detalii?.['RASPUNSURI_JSON']">
        <p class="fisa-lbl">Răspunsuri fișă medicală</p>
        <pre class="fisa-pre">{{ detalii['RASPUNSURI_JSON'] }}</pre>
      </div>

      <form [formGroup]="form" (ngSubmit)="finalizeaza()">
        <div class="form-grid2">
          <div class="form-group">
            <label class="form-label">Diagnostic confirmat *</label>
            <input formControlName="diagnosticConfirmat" placeholder="ex: Gripă sezonieră">
          </div>
          <div class="form-group">
            <label class="form-label">Decizie *</label>
            <select formControlName="decizia">
              <option value="RECOMANDARI">Recomandări generale</option>
              <option value="RETETA">Rețetă medicală</option>
              <option value="TRIMITERE">Trimitere investigații</option>
              <option value="SPITAL">Trimitere spital</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Observații</label>
          <textarea formControlName="observatiiDoctor" rows="2" placeholder="Note, recomandări..."></textarea>
        </div>

        <!-- RETETA -->
        <div *ngIf="form.get('decizia')?.value==='RETETA'" class="sub-section">
          <div class="sub-section-head">
            <span>💊 Medicamente prescrise</span>
            <button type="button" class="btn btn-ghost" style="padding:.35rem .75rem;font-size:.8rem" (click)="addMed()">+ Adaugă</button>
          </div>
          <div formArrayName="medicamente">
            <div *ngFor="let m of meds.controls; let i=index" [formGroupName]="i" class="med-row">
              <input formControlName="denumire" placeholder="Medicament">
              <input formControlName="doza" placeholder="Doză">
              <input formControlName="frecventa" placeholder="Frecvență">
              <input formControlName="durataZile" type="number" placeholder="Zile" style="max-width:80px">
              <button type="button" class="btn-remove" (click)="removeMed(i)">✕</button>
            </div>
          </div>
        </div>

        <!-- TRIMITERE -->
        <div *ngIf="form.get('decizia')?.value==='TRIMITERE' || form.get('decizia')?.value==='SPITAL'" class="sub-section">
          <div class="form-grid2">
            <div class="form-group">
              <label class="form-label">Destinație</label>
              <input formControlName="trimiterreDestinatie" placeholder="ex: Spital Județean">
            </div>
            <div class="form-group">
              <label class="form-label">Urgență</label>
              <select formControlName="trimiterreUrgenta">
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
                <option value="URGENTA_MAXIMA">Urgență maximă</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Motiv trimitere</label>
            <input formControlName="trimiterreMotiv">
          </div>
        </div>

        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" (click)="activ=null">Anulează</button>
          <button type="submit" class="btn btn-primary" [disabled]="form.invalid || loading">
            <span *ngIf="!loading">Finalizează consultația</span>
            <span *ngIf="loading" style="display:flex;align-items:center;gap:.5rem"><span class="spinner"></span> Se salvează...</span>
          </button>
        </div>

        <div *ngIf="success" class="alert alert-success" style="margin-top:1rem">✓ Consultația a fost finalizată cu succes!</div>
      </form>
    </div>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }
    .agenda-list { display:flex; flex-direction:column; gap:1rem; }
    .agenda-card { display:flex; align-items:center; gap:1.5rem; padding:1.25rem 1.5rem; border-left:4px solid var(--fog); transition:box-shadow .18s; }
    .agenda-card:hover { box-shadow:var(--s2); }
    .agenda-card.c2 { border-left-color:var(--amber); }
    .agenda-card.c3 { border-left-color:var(--rose); }

    .ac-time { text-align:center; min-width:60px; }
    .ac-ora { font-size:1.1rem; font-weight:700; color:var(--ink); }
    .ac-dur { font-size:.72rem; color:var(--muted); }
    .ac-body { flex:1; }
    .ac-top { display:flex; align-items:center; gap:.5rem; margin-bottom:.3rem; flex-wrap:wrap; }
    .ac-top strong { font-size:.95rem; color:var(--ink); }
    .ac-age { font-size:.8rem; color:var(--muted); }
    .ac-simptome { font-size:.82rem; color:var(--muted); margin-bottom:.2rem; }
    .ac-diag { font-size:.8rem; color:var(--ink-soft); }
    .ac-diag-lbl { color:var(--muted); }

    /* OVERLAY */
    .overlay { position:fixed; inset:0; background:rgba(10,22,40,.6); display:flex; align-items:center; justify-content:center; z-index:300; backdrop-filter:blur(3px); }
    .modal { background:var(--white); border-radius:20px; padding:2rem; width:100%; max-width:680px; max-height:88vh; overflow-y:auto; box-shadow:var(--s3); }
    .modal-head { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.5rem; padding-bottom:1.25rem; border-bottom:1px solid var(--fog); }
    .modal-head h3 { font-size:1.15rem; font-weight:800; margin-bottom:.3rem; }
    .modal-head p { color:var(--muted); font-size:.875rem; }
    .modal-close { background:none; border:none; font-size:1rem; color:var(--muted); cursor:pointer; padding:.4rem; border-radius:6px; }
    .modal-close:hover { background:var(--surface); }
    .fisa-box { background:var(--surface); border-radius:10px; padding:1rem 1.25rem; margin-bottom:1.5rem; }
    .fisa-lbl { font-size:.72rem; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-bottom:.4rem; }
    .fisa-pre { font-size:.75rem; font-family:'JetBrains Mono',monospace; white-space:pre-wrap; max-height:120px; overflow-y:auto; color:var(--ink-soft); }
    .sub-section { background:var(--surface); border-radius:10px; padding:1rem 1.25rem; margin-bottom:1rem; }
    .sub-section-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:.85rem; font-size:.875rem; font-weight:600; color:var(--ink); }
    .med-row { display:flex; gap:.4rem; margin-bottom:.4rem; flex-wrap:wrap; }
    .med-row input { flex:1; min-width:90px; }
    .btn-remove { padding:.4rem .6rem; background:#fee2e2; color:#991b1b; border:none; border-radius:6px; font-size:.8rem; cursor:pointer; flex-shrink:0; }
    .modal-foot { display:flex; justify-content:flex-end; gap:.75rem; margin-top:1.5rem; padding-top:1.25rem; border-top:1px solid var(--fog); }
  `]
})
export class AgendaComponent implements OnInit {
  agenda: AgendaItem[] = [];
  azi = new Date();
  activ: AgendaItem | null = null;
  detalii: any = null;
  loading = false;
  success = false;
  form: FormGroup;

  constructor(public auth: AuthService, private api: ApiService, private fb: FormBuilder) {
    this.form = this.fb.group({
      diagnosticConfirmat: ['', Validators.required],
      observatiiDoctor: [''],
      decizia: ['RECOMANDARI', Validators.required],
      medicamente: this.fb.array([]),
      trimiterreDestinatie: [''],
      trimiterreMotiv: [''],
      trimiterreUrgenta: ['NORMAL']
    });
  }

  ngOnInit(): void { this.api.getAgenda().subscribe(a => this.agenda = a); }
  get meds(): FormArray { return this.form.get('medicamente') as FormArray; }
  addMed(): void { this.meds.push(this.fb.group({ denumire: ['', Validators.required], doza: [''], frecventa: [''], durataZile: [7] })); }
  removeMed(i: number): void { this.meds.removeAt(i); }

  deschide(item: AgendaItem): void {
    this.activ = item; this.success = false;
    this.form.reset({ decizia: 'RECOMANDARI', trimiterreUrgenta: 'NORMAL' });
    this.api.getDetaliiConsultatie(item.programareId).subscribe(d => this.detalii = d);
  }

  finalizeaza(): void {
    this.loading = true;
    this.api.finalizeazaConsultatie(this.activ!.programareId, this.form.value).subscribe({
      next: () => {
        this.loading = false; this.success = true;
        this.agenda = this.agenda.filter(a => a.programareId !== this.activ!.programareId);
        setTimeout(() => this.activ = null, 2000);
      },
      error: () => { this.loading = false; }
    });
  }
}