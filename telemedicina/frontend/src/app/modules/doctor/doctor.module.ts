// ============================================================
// DOCTOR MODULE
// ============================================================
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { RouterModule, Routes, Router } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/core';
import { AuthService } from '../../core/services/core';
import { AgendaItem } from '../../core/models/models';

@Component({
  selector: 'app-doctor-agenda',
  template: `
<div class="layout">
  <nav class="sidebar">
    <h2>Telemedicina</h2>
    <p class="subtitlu">Portal medic</p>
    <ul>
      <li><a routerLink="/doctor/agenda" class="active">Agenda astazi</a></li>
      <li><a (click)="auth.logout()" class="logout">Iesire</a></li>
    </ul>
  </nav>
  <main class="content">
    <h2>Agenda de astazi — {{ today | date:'dd MMMM yyyy' }}</h2>

    <div *ngIf="agenda.length === 0" class="empty-state">
      Nicio programare pentru astazi.
    </div>

    <div *ngFor="let item of agenda" class="programare-card"
         [class.complexitate-3]="item.nivelComplexitate === 3"
         [class.complexitate-2]="item.nivelComplexitate === 2">
      <div class="card-header">
        <div class="ora">{{ item.dataOraStart | date:'HH:mm' }} — {{ item.dataOraStart | date:'HH:mm' }} (+{{ item.durataMinute }}min)</div>
        <div class="nivel-badge nivel-{{ item.nivelComplexitate }}">
          {{ item.nivelComplexitate === 1 ? 'Simplu' : item.nivelComplexitate === 2 ? 'Mediu' : 'Complex' }}
        </div>
        <div *ngIf="item.esteCopil" class="copil-badge">Copil</div>
      </div>
      <div class="pacient-info">
        <strong>{{ item.pacientNume }}</strong>
        <span>{{ item.varsta }} ani</span>
      </div>
      <div class="simptome">
        <span>{{ item.simptom1 }}</span>
        <span *ngIf="item.simptom2"> · {{ item.simptom2 }}</span>
        <span *ngIf="item.simptom3"> · {{ item.simptom3 }}</span>
      </div>
      <div class="diagnostic-prev" *ngIf="item.diagnosticProvizoriu1">
        <span class="label-d">Diagnostic provizoriu:</span> {{ item.diagnosticProvizoriu1 }}
        <span *ngIf="item.diagnosticProvizoriu2"> / {{ item.diagnosticProvizoriu2 }}</span>
      </div>
      <button class="btn-incepe" (click)="deschideConsultatie(item)">
        Incepe consultatia
      </button>
    </div>
  </main>

  <!-- Modal consultatie -->
  <div class="modal-overlay" *ngIf="consultatieActiva" (click)="inchideModal($event)">
    <div class="modal-content" (click)="$event.stopPropagation()">
      <h3>Consultatie: {{ consultatieActiva.pacientNume }}</h3>
      <div class="fisa-preview" *ngIf="detalii">
        <h4>Fisa completata de pacient</h4>
        <pre class="json-fisa">{{ detalii.RASPUNSURI_JSON | json }}</pre>
      </div>
      <form [formGroup]="consultatieForm" (ngSubmit)="finalizeaza()">
        <div class="field">
          <label>Diagnostic confirmat *</label>
          <input formControlName="diagnosticConfirmat" placeholder="ex: Gripa sezoniera">
        </div>
        <div class="field">
          <label>Observatii</label>
          <textarea formControlName="observatiiDoctor" rows="3" placeholder="Note, recomandari..."></textarea>
        </div>
        <div class="field">
          <label>Decizie *</label>
          <select formControlName="decizia" (change)="onDecizieChange()">
            <option value="RECOMANDARI">Recomandari</option>
            <option value="RETETA">Reteta medicala</option>
            <option value="TRIMITERE">Trimitere investigatii</option>
            <option value="SPITAL">Trimitere spital</option>
          </select>
        </div>

        <!-- Reteta -->
        <div *ngIf="consultatieForm.get('decizia')?.value === 'RETETA'" class="reteta-section">
          <h4>Medicamente prescrise</h4>
          <div formArrayName="medicamente">
            <div *ngFor="let med of medicamenteArray.controls; let i = index"
                 [formGroupName]="i" class="med-row">
              <input formControlName="denumire" placeholder="Denumire medicament">
              <input formControlName="doza" placeholder="Doza">
              <input formControlName="frecventa" placeholder="Frecventa">
              <input formControlName="durataZile" type="number" placeholder="Zile">
              <input formControlName="instructiuni" placeholder="Instructiuni">
              <button type="button" class="btn-remove" (click)="removeMed(i)">✕</button>
            </div>
          </div>
          <button type="button" class="btn-add-med" (click)="addMed()">+ Adauga medicament</button>
        </div>

        <!-- Trimitere -->
        <div *ngIf="['TRIMITERE','SPITAL'].includes(consultatieForm.get('decizia')?.value || '')">
          <div class="field">
            <label>Destinatie</label>
            <input formControlName="trimiterreDestinatie" placeholder="ex: Spitalul Judetean, Cardiologie">
          </div>
          <div class="field">
            <label>Motiv</label>
            <input formControlName="trimiterreMotiv" placeholder="Motivul trimiterii">
          </div>
          <div class="field">
            <label>Urgenta</label>
            <select formControlName="trimiterreUrgenta">
              <option value="NORMAL">Normal</option>
              <option value="URGENT">Urgent</option>
              <option value="URGENTA_MAXIMA">Urgenta maxima</option>
            </select>
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-cancel" (click)="consultatieActiva = null">Anuleaza</button>
          <button type="submit" [disabled]="consultatieForm.invalid || loading">
            {{ loading ? 'Se salveaza...' : 'Finalizeaza consultatia' }}
          </button>
        </div>
        <div class="success" *ngIf="succes">Consultatia a fost finalizata!</div>
      </form>
    </div>
  </div>
</div>`,
  styles: [`
.layout { display:grid; grid-template-columns:220px 1fr; min-height:100vh; }
.sidebar { background:#1a1f36; color:#fff; padding:1.5rem 1rem; }
.sidebar h2 { font-size:1.1rem; color:#60a5fa; margin-bottom:0; }
.subtitlu { font-size:.75rem; color:#64748b; margin:0 0 1.5rem; }
.sidebar ul { list-style:none; padding:0; }
.sidebar a { display:block; padding:.5rem .75rem; border-radius:8px; color:#cbd5e1; text-decoration:none; cursor:pointer; }
.sidebar a.active { background:#2d3748; color:#fff; }
.sidebar a.logout { color:#f87171; }
.content { padding:2rem; background:#f8fafc; }
h2 { color:#111827; margin-bottom:1.5rem; }
.empty-state { color:#9ca3af; }
.programare-card { background:#fff; border-radius:12px; padding:1.25rem; margin-bottom:1rem; box-shadow:0 1px 4px rgba(0,0,0,.06); border-left:4px solid #e5e7eb; }
.programare-card.complexitate-2 { border-left-color:#f59e0b; }
.programare-card.complexitate-3 { border-left-color:#dc2626; }
.card-header { display:flex; align-items:center; gap:.75rem; margin-bottom:.5rem; }
.ora { font-weight:500; color:#374151; }
.nivel-badge { padding:.2rem .6rem; border-radius:4px; font-size:.75rem; font-weight:500; }
.nivel-1 { background:#d1fae5; color:#065f46; }
.nivel-2 { background:#fef3c7; color:#92400e; }
.nivel-3 { background:#fee2e2; color:#991b1b; }
.copil-badge { background:#e0e7ff; color:#3730a3; padding:.2rem .6rem; border-radius:4px; font-size:.75rem; }
.pacient-info { display:flex; gap:.75rem; align-items:center; margin-bottom:.25rem; }
.pacient-info strong { font-size:1rem; }
.simptome { color:#6b7280; font-size:.9rem; margin-bottom:.25rem; }
.diagnostic-prev { font-size:.85rem; color:#374151; margin-bottom:.75rem; }
.label-d { color:#9ca3af; }
.btn-incepe { padding:.5rem 1rem; background:#1a56db; color:#fff; border:none; border-radius:8px; cursor:pointer; }
.modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,.5); display:flex; align-items:center; justify-content:center; z-index:100; }
.modal-content { background:#fff; border-radius:16px; padding:2rem; width:100%; max-width:680px; max-height:90vh; overflow-y:auto; }
.modal-content h3 { margin:0 0 1rem; }
.fisa-preview { background:#f8fafc; border-radius:8px; padding:1rem; margin-bottom:1rem; }
.fisa-preview h4 { margin:0 0 .5rem; font-size:.85rem; color:#6b7280; }
.json-fisa { font-size:.75rem; white-space:pre-wrap; color:#374151; max-height:150px; overflow-y:auto; }
.field { display:flex; flex-direction:column; gap:4px; margin-bottom:1rem; }
label { font-size:.85rem; color:#374151; font-weight:500; }
input, select, textarea { padding:.6rem .8rem; border:1px solid #d1d5db; border-radius:8px; font-size:.9rem; }
.reteta-section { background:#f0fff4; border-radius:8px; padding:1rem; margin-bottom:1rem; }
.reteta-section h4 { margin:0 0 .75rem; color:#065f46; }
.med-row { display:flex; gap:.5rem; margin-bottom:.5rem; flex-wrap:wrap; }
.med-row input { flex:1; min-width:120px; }
.btn-remove { padding:.3rem .6rem; background:#fee2e2; color:#991b1b; border:1px solid #fca5a5; border-radius:6px; cursor:pointer; }
.btn-add-med { padding:.4rem .8rem; background:#d1fae5; color:#065f46; border:1px solid #a7f3d0; border-radius:6px; cursor:pointer; font-size:.85rem; }
.modal-actions { display:flex; gap:1rem; justify-content:flex-end; margin-top:1.5rem; }
.btn-cancel { padding:.6rem 1.2rem; border:1px solid #d1d5db; border-radius:8px; background:#fff; cursor:pointer; }
button[type=submit] { padding:.6rem 1.5rem; background:#1a56db; color:#fff; border:none; border-radius:8px; cursor:pointer; }
button[type=submit]:disabled { opacity:.6; }
.success { color:#059669; margin-top:1rem; }
  `]
})
class AgendaComponent implements OnInit {
  agenda: AgendaItem[] = [];
  today = new Date();
  consultatieActiva: AgendaItem | null = null;
  detalii: any = null;
  loading = false; succes = false;
  consultatieForm: FormGroup;

  constructor(private api: ApiService, public auth: AuthService, private fb: FormBuilder) {
    this.consultatieForm = this.fb.group({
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

  get medicamenteArray(): FormArray { return this.consultatieForm.get('medicamente') as FormArray; }

  deschideConsultatie(item: AgendaItem): void {
    this.consultatieActiva = item;
    this.succes = false;
    this.api.getDetaliiConsultatie(item.programareId).subscribe(d => this.detalii = d);
  }

  onDecizieChange(): void {
    if (this.consultatieForm.get('decizia')?.value === 'RETETA' && this.medicamenteArray.length === 0) {
      this.addMed();
    }
  }

  addMed(): void {
    this.medicamenteArray.push(this.fb.group({
      denumire: ['', Validators.required], doza: [''], frecventa: [''], durataZile: [7], instructiuni: ['']
    }));
  }

  removeMed(i: number): void { this.medicamenteArray.removeAt(i); }

  finalizeaza(): void {
    this.loading = true;
    this.api.finalizeazaConsultatie(this.consultatieActiva!.programareId, this.consultatieForm.value).subscribe({
      next: () => {
        this.loading = false; this.succes = true;
        this.agenda = this.agenda.filter(a => a.programareId !== this.consultatieActiva!.programareId);
        setTimeout(() => this.consultatieActiva = null, 2000);
      },
      error: () => { this.loading = false; }
    });
  }

  inchideModal(e: Event): void { this.consultatieActiva = null; }
}

const routes: Routes = [
  { path: 'agenda', component: AgendaComponent },
  { path: '', redirectTo: 'agenda', pathMatch: 'full' }
];

@NgModule({
  declarations: [AgendaComponent],
  imports: [CommonModule, ReactiveFormsModule, RouterModule.forChild(routes)]
})
export class DoctorModule {}
