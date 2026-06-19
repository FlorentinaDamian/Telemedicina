import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { StatisticiAdminComponent } from '../statistici/statistici-admin.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatePipe, StatisticiAdminComponent],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <div class="navbar-brand">
      <div class="brand-mark">+</div>TeleMedicina Admin
    </div>
    <div class="navbar-nav">
      <a class="nav-link" [class.active]="tab==='pacienti'" (click)="tab='pacienti'"><span class="nav-icon">◉</span> Pacienți</a>
      <a class="nav-link" [class.active]="tab==='doctori'" (click)="tab='doctori'"><span class="nav-icon">✚</span> Doctori</a>
      <a class="nav-link" [class.active]="tab==='programari'" (click)="tab='programari'">
        <span class="nav-icon">◷</span> Programări
        <span *ngIf="programari.length" class="nav-badge">{{ programari.length }}</span>
      </a>
      <a class="nav-link" [class.active]="tab==='abonamente'" (click)="tab='abonamente'">
        <span class="nav-icon">⚠</span> Expirări
        <span *ngIf="abonamente.length" class="nav-badge">{{ abonamente.length }}</span>
      </a>
      <a class="nav-link" [class.active]="tab==='retete'" (click)="switchTab('retete')"><span class="nav-icon">◉</span> Rețete</a>
      <a class="nav-link" [class.active]="tab==='trimiteri'" (click)="switchTab('trimiteri')"><span class="nav-icon">↗</span> Trimiteri</a>
      <a class="nav-link" [class.active]="tab==='plati'" (click)="switchTab('plati')"><span class="nav-icon">💳</span> Plăți</a>
      <a class="nav-link" [class.active]="tab==='consultatii'" (click)="switchTab('consultatii')"><span class="nav-icon">♥</span> Consultatii</a>
      <a class="nav-link" [class.active]="tab==='statistici'" (click)="switchTab('statistici')"><span class="nav-icon">📊</span> Statistici</a>
    </div>
    <div class="navbar-end">
      <div class="nav-meta">
        <span class="nav-name">Admin</span>
        <span class="nav-role">Administrator</span>
      </div>
      <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">

    <!-- STATS -->
    <div class="mini-stats">
      <div class="ms-card"><div class="ms-val">{{ pacienti.length }}</div><div class="ms-label">Pacienți totali</div></div>
      <div class="ms-card"><div class="ms-val">{{ doctori.length }}</div><div class="ms-label">Doctori</div></div>
      <div class="ms-card"><div class="ms-val">{{ programari.length }}</div><div class="ms-label">Programări azi</div></div>
      <div class="ms-card warn"><div class="ms-val">{{ abonamente.length }}</div><div class="ms-label">Expirări curând</div></div>
    </div>

    <!-- ALERTS -->
    <div *ngIf="successMsg" class="alert alert-success">{{ successMsg }}</div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

    <!-- HEADER + ACTIUNI -->
    <div class="tab-header">
      <h1>{{ tabLabel() }}</h1>
      <div class="tab-actions">
        <input *ngIf="tab==='pacienti'" [(ngModel)]="searchP" placeholder="🔍 Caută după nume, email..." class="search-input">
        <input *ngIf="tab==='doctori'" [(ngModel)]="searchD" placeholder="🔍 Caută doctor..." class="search-input">
        <input *ngIf="tab==='programari'" [(ngModel)]="searchProg" placeholder="🔍 Caută pacient/doctor..." class="search-input">
        <button *ngIf="tab==='pacienti'" class="btn btn-primary" (click)="openModal('create-pacient')">+ Pacient nou</button>
        <button *ngIf="tab==='doctori'" class="btn btn-primary" (click)="openModal('create-doctor')">+ Doctor nou</button>
        <button *ngIf="tab==='programari'" class="btn btn-primary" (click)="openModal('create-programare')">+ Programare nouă</button>
      </div>
    </div>

    <!-- PACIENTI -->
    <div *ngIf="tab==='pacienti'">
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Pacient</th><th>Vârstă</th><th>Email</th><th>Telefon</th><th>Abonament</th><th>Expiră</th><th>Acțiuni</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of filtreaza(pacienti, searchP, ['NUME','PRENUME','EMAIL'])">
              <td>
                <div class="td-name">{{ p['PRENUME'] }} {{ p['NUME'] }}</div>
                <span class="badge badge-purple" *ngIf="p['ESTE_COPIL']===1">Copil</span>
              </td>
              <td>{{ p['VARSTA'] }}</td>
              <td class="mono">{{ p['EMAIL'] }}</td>
              <td class="mono">{{ p['TELEFON'] || '—' }}</td>
              <td>
                <span class="badge" [class.badge-green]="p['ABONAMENT_STARE']==='ACTIV'" [class.badge-red]="p['ABONAMENT_STARE']!=='ACTIV'">
                  {{ p['ABONAMENT_STARE'] || 'INACTIV' }}
                </span>
              </td>
              <td class="mono">{{ p['ABONAMENT_EXPIRA'] ? (p['ABONAMENT_EXPIRA'] | date:'dd.MM.yyyy') : '—' }}</td>
              <td>
                <div class="action-btns">
                  <button class="btn-action btn-edit" (click)="openModal('edit-pacient', p)" title="Editează">✏</button>
                  <button class="btn-action btn-delete" (click)="confirmDelete('pacient', p)" title="Șterge">✕</button>
                </div>
              </td>
            </tr>
            <tr *ngIf="filtreaza(pacienti,searchP,['NUME','PRENUME','EMAIL']).length===0">
              <td colspan="7" class="empty-row">Niciun rezultat</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- DOCTORI -->
    <div *ngIf="tab==='doctori'">
      <div class="table-wrap">
        <table>
          <thead><tr><th>Doctor</th><th>Specialitate</th><th>Email</th><th>Status</th><th>Acțiuni</th></tr></thead>
          <tbody>
            <tr *ngFor="let d of filtreaza(doctori, searchD, ['NUME','PRENUME','EMAIL'])">
              <td><div class="td-name">Dr. {{ d['PRENUME'] }} {{ d['NUME'] }}</div></td>
              <td>{{ d['SPECIALITATE'] }}</td>
              <td class="mono">{{ d['EMAIL'] }}</td>
              <td>
                <span class="badge" [class.badge-green]="d['ACTIV']===1" [class.badge-red]="d['ACTIV']!==1">
                  {{ d['ACTIV']===1 ? 'Activ' : 'Inactiv' }}
                </span>
              </td>
              <td>
                <div class="action-btns">
                  <button class="btn-action btn-edit" (click)="openModal('edit-doctor', d)" title="Editează">✏</button>
                  <button
                    class="btn-action"
                    [class.btn-activate]="d['ACTIV']!==1"
                    [class.btn-deactivate]="d['ACTIV']===1"
                    (click)="toggleDoctorStatus(d)"
                    [title]="d['ACTIV']===1 ? 'Dezactivează' : 'Activează'">
                    {{ d['ACTIV']===1 ? '⏸' : '▶' }}
                  </button>
                  <button class="btn-action btn-delete" (click)="confirmDelete('doctor', d)" title="Șterge">✕</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- PROGRAMARI -->
    <div *ngIf="tab==='programari'">
      <div class="table-wrap" *ngIf="filtreaza(programari, searchProg, ['PACIENT_NUME','DOCTOR_NUME']).length>0">
        <table>
          <thead>
            <tr><th>Ora</th><th>Pacient</th><th>Doctor</th><th>Simptome</th><th>Nivel</th><th>Stare</th><th>Acțiuni</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of filtreaza(programari, searchProg, ['PACIENT_NUME','DOCTOR_NUME'])">
              <td class="mono">{{ p['DATA_ORA_START'] | date:'HH:mm' }}</td>
              <td><div class="td-name">{{ p['PACIENT_NUME'] }}</div></td>
              <td>{{ p['DOCTOR_NUME'] }}</td>
              <td>{{ p['SIMPTOM_1'] }}</td>
              <td>
                <span class="badge"
                  [class.badge-green]="(p['NIVEL_COMPLEXITATE']||1)===1"
                  [class.badge-amber]="(p['NIVEL_COMPLEXITATE']||1)===2"
                  [class.badge-red]="(p['NIVEL_COMPLEXITATE']||1)===3">
                  {{ p['NIVEL_COMPLEXITATE']===1?'Simplu':p['NIVEL_COMPLEXITATE']===2?'Mediu':'Complex' }}
                </span>
              </td>
              <td>
                <span class="badge"
                  [class.badge-blue]="p['PROGRAMARE_STARE']==='CONFIRMATA'"
                  [class.badge-green]="p['PROGRAMARE_STARE']==='FINALIZATA'"
                  [class.badge-red]="p['PROGRAMARE_STARE']==='ANULATA'"
                  [class.badge-amber]="p['PROGRAMARE_STARE']==='IN_ASTEPTARE'">
                  {{ p['PROGRAMARE_STARE'] }}
                </span>
              </td>
              <td>
                <button
                  *ngIf="p['PROGRAMARE_STARE']!=='ANULATA' && p['PROGRAMARE_STARE']!=='FINALIZATA'"
                  class="btn-action btn-delete"
                  (click)="confirmAnulareProgramare(p)"
                  title="Anulează programare">
                  ✕ Anulează
                </button>
                <span *ngIf="p['PROGRAMARE_STARE']==='ANULATA' || p['PROGRAMARE_STARE']==='FINALIZATA'" class="txt-muted">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="filtreaza(programari, searchProg, ['PACIENT_NUME','DOCTOR_NUME']).length===0" class="card empty" style="padding:3rem">
        <span class="empty-icon">📅</span><p>Nu există programări</p>
      </div>
    </div>

    <!-- ABONAMENTE EXPIRARE -->
    <div *ngIf="tab==='abonamente'">
      <div class="table-wrap" *ngIf="abonamente.length>0">
        <table>
          <thead><tr><th>Pacient</th><th>Email</th><th>Tip</th><th>Expiră</th><th>Zile rămase</th></tr></thead>
          <tbody>
            <tr *ngFor="let a of abonamente" [class.row-urgent]="a['ZILE_RAMASE']<=2">
              <td><div class="td-name">{{ a['PACIENT_NUME'] }}</div></td>
              <td class="mono">{{ a['EMAIL'] }}</td>
              <td>{{ a['TIP'] }}</td>
              <td class="mono">{{ a['DATA_EXPIRARE'] | date:'dd.MM.yyyy' }}</td>
              <td>
                <span class="badge" [class.badge-red]="a['ZILE_RAMASE']<=2" [class.badge-amber]="a['ZILE_RAMASE']>2">
                  {{ a['ZILE_RAMASE'] }} zile
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="abonamente.length===0" class="card empty" style="padding:3rem">
        <span class="empty-icon">✓</span><p>Niciun abonament nu expiră în următoarele 7 zile</p>
      </div>
    </div>

    <!-- RETETE ADMIN -->
    <div *ngIf="tab==='retete'">
      <div class="search-bar-wrap"><input [(ngModel)]="searchRetete" placeholder="🔍 Caută după pacient, diagnostic..." class="search-input"></div>
      <div *ngIf="loadingTab" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
      <div class="table-wrap" *ngIf="!loadingTab && filtrateRetete().length > 0">
        <table>
          <thead><tr><th>Data</th><th>Pacient</th><th>Doctor</th><th>Diagnostic</th><th>Tip</th><th>Stare</th></tr></thead>
          <tbody>
            <tr *ngFor="let r of filtrateRetete()">
              <td class="mono">{{ r['emisaLa'] | date:'dd.MM.yyyy' }}</td>
              <td><div class="td-name">{{ r['pacientNume'] }}</div></td>
              <td>{{ r['doctorNume'] }}</td>
              <td>{{ r['diagnosticAsociat'] || '—' }}</td>
              <td><span class="badge badge-amber" *ngIf="r['autoGenerata']==1">Auto</span><span class="badge badge-blue" *ngIf="r['autoGenerata']!=1">Doctor</span></td>
              <td><span class="badge" [class.badge-green]="r['stare']==='ACTIVA'" [class.badge-red]="r['stare']!=='ACTIVA'">{{ r['stare'] }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loadingTab && filtrateRetete().length===0" class="card empty" style="padding:3rem"><span class="empty-icon">💊</span><p>Nicio rețetă</p></div>
    </div>

    <!-- TRIMITERI ADMIN -->
    <div *ngIf="tab==='trimiteri'">
      <div class="search-bar-wrap"><input [(ngModel)]="searchTrimiteri" placeholder="🔍 Caută după pacient, destinație..." class="search-input"></div>
      <div *ngIf="loadingTab" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
      <div class="table-wrap" *ngIf="!loadingTab && filtrateTrimiteri().length > 0">
        <table>
          <thead><tr><th>Data</th><th>Pacient</th><th>Doctor</th><th>Tip</th><th>Destinație</th><th>Urgență</th></tr></thead>
          <tbody>
            <tr *ngFor="let t of filtrateTrimiteri()">
              <td class="mono">{{ t['emisaLa'] | date:'dd.MM.yyyy' }}</td>
              <td><div class="td-name">{{ t['pacientNume'] }}</div></td>
              <td>{{ t['doctorNume'] }}</td>
              <td><span class="badge" [ngClass]="tipTrimitereClass(t['tip'])">{{ t['tip'] }}</span></td>
              <td>{{ t['destinatie'] || '—' }}</td>
              <td><span class="badge" [ngClass]="urgentaClass(t['urgenta'])">{{ t['urgenta'] }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loadingTab && filtrateTrimiteri().length===0" class="card empty" style="padding:3rem"><span class="empty-icon">📋</span><p>Nicio trimitere</p></div>
    </div>

    <!-- PLATI ADMIN -->
    <div *ngIf="tab==='plati'">
      <div *ngIf="loadingTab" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
      <div *ngIf="!loadingTab">
        <div class="mini-stats" style="margin-bottom:1.25rem" *ngIf="statisticiPlati">
          <div class="ms-card"><div class="ms-val">{{ statisticiPlati.general['totalReusit'] | number:'1.0-0' }}</div><div class="ms-label">Total încasat (RON)</div></div>
          <div class="ms-card"><div class="ms-val">{{ statisticiPlati.general['tranzactiiResite'] }}</div><div class="ms-label">Plăți reușite</div></div>
          <div class="ms-card warn"><div class="ms-val">{{ statisticiPlati.general['tranzactiiEsuate'] }}</div><div class="ms-label">Plăți eșuate</div></div>
          <div class="ms-card"><div class="ms-val">{{ statisticiPlati.general['totalRamburs'] | number:'1.0-0' }}</div><div class="ms-label">Total rambursat (RON)</div></div>
        </div>
        <div class="table-wrap" *ngIf="plati.length > 0">
          <table>
            <thead><tr><th>Data</th><th>Pacient</th><th>Email</th><th>Abonament</th><th>Sumă (RON)</th><th>Metodă</th><th>Stare</th></tr></thead>
            <tbody>
              <tr *ngFor="let p of plati">
                <td class="mono">{{ p['dataPlatii'] | date:'dd.MM.yyyy HH:mm' }}</td>
                <td><div class="td-name">{{ p['pacientNume'] }}</div></td>
                <td class="mono">{{ p['email'] }}</td>
                <td><span class="badge badge-blue">{{ p['abonamentTip'] }}</span></td>
                <td><strong>{{ p['suma'] | number:'1.2-2' }}</strong></td>
                <td class="mono">{{ p['metoda'] || '—' }}</td>
                <td><span class="badge" [class.badge-green]="p['stare']==='REUSIT'" [class.badge-red]="p['stare']==='ESUAT'" [class.badge-amber]="p['stare']==='RAMBURS'">{{ p['stare'] }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div *ngIf="plati.length===0" class="card empty" style="padding:3rem"><span class="empty-icon">💳</span><p>Nicio plată înregistrată</p></div>
      </div>
    </div>

    <!-- CONSULTATII ADMIN -->
    <div *ngIf="tab==='consultatii'">
      <div *ngIf="loadingTab" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
      <div class="table-wrap" *ngIf="!loadingTab && consultatii.length > 0">
        <table>
          <thead><tr><th>Data</th><th>Pacient</th><th>Doctor</th><th>Diagnostic</th><th>Decizie</th></tr></thead>
          <tbody>
            <tr *ngFor="let c of consultatii">
              <td class="mono">{{ c['inceputLa'] | date:'dd.MM.yyyy HH:mm' }}</td>
              <td><div class="td-name">{{ c['pacientNume'] }}</div></td>
              <td>{{ c['doctorNume'] }}</td>
              <td>{{ c['diagnosticConfirmat'] || '—' }}</td>
              <td><span class="badge" [ngClass]="decizieClass(c['decizie'])">{{ c['decizie'] || 'RECOMANDARI' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div *ngIf="!loadingTab && consultatii.length===0" class="card empty" style="padding:3rem"><span class="empty-icon">♥</span><p>Nicio consultație finalizată</p></div>
    </div>

    <!-- STATISTICI -->
    <div *ngIf="tab==='statistici'">
      <app-statistici-admin></app-statistici-admin>
    </div>

  </div>
</div>

<!-- ===== MODALS ===== -->
<div class="modal-overlay" *ngIf="modalType" (click)="closeModal()">
  <div class="modal" (click)="$event.stopPropagation()">

    <!-- DELETE CONFIRM -->
    <ng-container *ngIf="modalType==='delete-confirm'">
      <div class="modal-header">
        <h3>Confirmare ștergere</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="delete-warning">
          <div class="dw-icon">⚠</div>
          <p>Ești sigur că vrei să ștergi contul <strong>{{ deleteTarget?.['PRENUME'] }} {{ deleteTarget?.['NUME'] }}</strong>?</p>
          <p class="dw-sub">Această acțiune este ireversibilă.</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-danger" (click)="executeDelete()" [disabled]="isProcessing">
          {{ isProcessing ? 'Se șterge...' : 'Șterge contul' }}
        </button>
      </div>
    </ng-container>

    <!-- ANULARE PROGRAMARE ADMIN -->
    <ng-container *ngIf="modalType==='anulare-programare'">
      <div class="modal-header">
        <h3>Anulare programare</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <div class="delete-warning">
          <div class="dw-icon">📅</div>
          <p>Anulezi programarea lui <strong>{{ anulareProg?.['PACIENT_NUME'] }}</strong> la <strong>{{ anulareProg?.['DATA_ORA_START'] | date:'dd MMM, HH:mm' }}</strong>?</p>
          <p class="dw-sub">Doctor: {{ anulareProg?.['DOCTOR_NUME'] }}</p>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Nu</button>
        <button class="btn btn-danger" (click)="anuleazaProgramare()" [disabled]="isProcessing">
          {{ isProcessing ? 'Se anulează...' : 'Da, anulează' }}
        </button>
      </div>
    </ng-container>

    <!-- CREATE PACIENT -->
    <ng-container *ngIf="modalType==='create-pacient'">
      <div class="modal-header">
        <h3>Pacient nou</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form [formGroup]="createPacientForm">
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Prenume</label><input formControlName="prenume"></div>
            <div class="form-group"><label class="form-label">Nume</label><input formControlName="nume"></div>
          </div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" formControlName="email" placeholder="email@exemplu.ro"></div>
          <div class="form-group"><label class="form-label">Parolă temporară</label><input type="password" formControlName="parola" placeholder="Minim 8 caractere"></div>
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Telefon</label><input formControlName="telefon" placeholder="07xx xxx xxx"></div>
            <div class="form-group"><label class="form-label">Data nașterii</label><input type="date" formControlName="dataNastere"></div>
          </div>
          <div class="form-group"><label class="form-label">CNP</label><input formControlName="cnp" placeholder="1234567890123" maxlength="13"></div>
          <div class="form-group"><label class="form-label">Adresă</label><input formControlName="adresa"></div>
        </form>
        <div *ngIf="modalError" class="form-error" style="margin-top:.75rem">{{ modalError }}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-primary" (click)="createPacient()" [disabled]="createPacientForm.invalid || isProcessing">
          {{ isProcessing ? 'Se creează...' : 'Creează cont' }}
        </button>
      </div>
    </ng-container>

    <!-- CREATE DOCTOR -->
    <ng-container *ngIf="modalType==='create-doctor'">
      <div class="modal-header">
        <h3>Doctor nou</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form [formGroup]="createDoctorForm">
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Prenume</label><input formControlName="prenume"></div>
            <div class="form-group"><label class="form-label">Nume</label><input formControlName="nume"></div>
          </div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" formControlName="email"></div>
          <div class="form-group"><label class="form-label">Parolă temporară</label><input type="password" formControlName="parola" placeholder="Minim 8 caractere"></div>
          <div class="form-group">
            <label class="form-label">Specialitate</label>
            <select formControlName="specialitate">
              <option value="MEDICINA_GENERALA">Medicină generală</option>
              <option value="PEDIATRIE">Pediatrie</option>
              <option value="CARDIOLOGIE">Cardiologie</option>
              <option value="DERMATOLOGIE">Dermatologie</option>
              <option value="NEUROLOGIE">Neurologie</option>
              <option value="ORTOPEDIE">Ortopedie</option>
              <option value="PSIHIATRIE">Psihiatrie</option>
            </select>
          </div>
        </form>
        <div *ngIf="modalError" class="form-error" style="margin-top:.75rem">{{ modalError }}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-primary" (click)="createDoctor()" [disabled]="createDoctorForm.invalid || isProcessing">
          {{ isProcessing ? 'Se creează...' : 'Creează cont' }}
        </button>
      </div>
    </ng-container>

    <!-- EDIT PACIENT -->
    <ng-container *ngIf="modalType==='edit-pacient'">
      <div class="modal-header">
        <h3>Editează pacient</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form [formGroup]="editPacientForm">
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Prenume</label><input formControlName="prenume"></div>
            <div class="form-group"><label class="form-label">Nume</label><input formControlName="nume"></div>
          </div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" formControlName="email"></div>
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Telefon</label><input formControlName="telefon"></div>
            <div class="form-group">
              <label class="form-label">Abonament</label>
              <select formControlName="abonamentStare">
                <option value="ACTIV">ACTIV</option>
                <option value="INACTIV">INACTIV</option>
                <option value="EXPIRAT">EXPIRAT</option>
              </select>
            </div>
          </div>
          <div class="form-group"><label class="form-label">Adresă</label><input formControlName="adresa"></div>
        </form>
        <div *ngIf="modalError" class="form-error" style="margin-top:.75rem">{{ modalError }}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-primary" (click)="saveEditPacient()" [disabled]="editPacientForm.invalid || isProcessing">
          {{ isProcessing ? 'Se salvează...' : 'Salvează' }}
        </button>
      </div>
    </ng-container>

    <!-- EDIT DOCTOR -->
    <ng-container *ngIf="modalType==='edit-doctor'">
      <div class="modal-header">
        <h3>Editează doctor</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form [formGroup]="editDoctorForm">
          <div class="form-grid2">
            <div class="form-group"><label class="form-label">Prenume</label><input formControlName="prenume"></div>
            <div class="form-group"><label class="form-label">Nume</label><input formControlName="nume"></div>
          </div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" formControlName="email"></div>
          <div class="form-group">
            <label class="form-label">Specialitate</label>
            <select formControlName="specialitate">
              <option value="MEDICINA_GENERALA">Medicină generală</option>
              <option value="PEDIATRIE">Pediatrie</option>
              <option value="CARDIOLOGIE">Cardiologie</option>
              <option value="DERMATOLOGIE">Dermatologie</option>
              <option value="NEUROLOGIE">Neurologie</option>
              <option value="ORTOPEDIE">Ortopedie</option>
              <option value="PSIHIATRIE">Psihiatrie</option>
            </select>
          </div>
        </form>
        <div *ngIf="modalError" class="form-error" style="margin-top:.75rem">{{ modalError }}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-primary" (click)="saveEditDoctor()" [disabled]="editDoctorForm.invalid || isProcessing">
          {{ isProcessing ? 'Se salvează...' : 'Salvează' }}
        </button>
      </div>
    </ng-container>

    <!-- CREATE PROGRAMARE -->
    <ng-container *ngIf="modalType==='create-programare'">
      <div class="modal-header">
        <h3>Programare nouă</h3>
        <button class="modal-close" (click)="closeModal()">✕</button>
      </div>
      <div class="modal-body">
        <form [formGroup]="createProgramareForm">
          <div class="form-group">
            <label class="form-label">Pacient</label>
            <select formControlName="pacientId">
              <option value="">— Selectează pacient —</option>
              <option *ngFor="let p of pacienti" [value]="p['ID']">
                {{ p['PRENUME'] }} {{ p['NUME'] }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Doctor</label>
            <select formControlName="doctorId">
              <option value="">— Selectează doctor —</option>
              <option *ngFor="let d of doctoriActivi" [value]="d['ID']">
                Dr. {{ d['PRENUME'] }} {{ d['NUME'] }} — {{ d['SPECIALITATE'] }}
              </option>
            </select>
          </div>
          <div class="form-grid2">
            <div class="form-group">
              <label class="form-label">Data și ora</label>
              <input type="datetime-local" formControlName="dataOraStart">
            </div>
            <div class="form-group">
              <label class="form-label">Durată (minute)</label>
              <select formControlName="durataMinute">
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="45">45 min</option>
                <option value="60">60 min</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Motiv / Simptom</label>
            <input formControlName="simptom" placeholder="ex: Control periodic, durere de cap...">
          </div>
        </form>
        <div *ngIf="modalError" class="form-error" style="margin-top:.75rem">{{ modalError }}</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" (click)="closeModal()">Anulează</button>
        <button class="btn btn-primary" (click)="createProgramare()" [disabled]="createProgramareForm.invalid || isProcessing">
          {{ isProcessing ? 'Se creează...' : 'Creează programare' }}
        </button>
      </div>
    </ng-container>

  </div>
</div>
  `,
  styles: [`
    :host { display:block; }
    .nav-badge { background:var(--rose); color:var(--white); font-size:.65rem; font-weight:700; padding:.1rem .45rem; border-radius:999px; margin-left:.3rem; }
    .mini-stats { display:grid; grid-template-columns:repeat(4,1fr); gap:1.25rem; margin-bottom:2rem; }
    .ms-card { background:var(--white); border-radius:14px; border:1px solid var(--fog); padding:1.25rem 1.4rem; box-shadow:var(--s1); }
    .ms-card.warn .ms-val { color:var(--amber); }
    .ms-val { font-size:2rem; font-weight:900; color:var(--ink); letter-spacing:-.5px; }
    .ms-label { font-size:.75rem; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-top:.15rem; }
    .tab-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem; flex-wrap:wrap; gap:1rem; }
    .tab-header h1 { font-size:1.5rem; font-weight:800; }
    .tab-actions { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; }
    .search-input { width:280px; }
    .action-btns { display:flex; align-items:center; gap:.4rem; }
    .btn-action {
      height:30px; padding:0 .6rem; border-radius:8px; border:1px solid var(--fog);
      background:var(--surface); display:flex; align-items:center; justify-content:center;
      font-size:.8rem; transition:all .18s; cursor:pointer; white-space:nowrap;
    }
    .btn-edit:hover { background:var(--teal-pale); border-color:var(--teal); color:var(--teal); }
    .btn-delete:hover { background:#fee2e2; border-color:#fca5a5; color:#dc2626; }
    .btn-activate:hover { background:#d1fae5; border-color:#6ee7b7; color:#059669; }
    .btn-deactivate:hover { background:#fef3c7; border-color:#fcd34d; color:#d97706; }
    .txt-muted { color:var(--muted); font-size:.8rem; }
    .empty-row { text-align:center; padding:2rem; color:var(--muted); font-size:.875rem; }
    .row-urgent td { background:#fffbeb; }

    /* MODAL */
    .modal-overlay { position:fixed; inset:0; background:rgba(10,22,40,.55); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:1000; padding:1rem; }
    .modal { background:var(--white); border-radius:20px; box-shadow:var(--s3); width:100%; max-width:520px; max-height:90vh; overflow-y:auto; border:1px solid var(--fog); }
    .modal-header { display:flex; justify-content:space-between; align-items:center; padding:1.5rem 1.75rem; border-bottom:1px solid var(--fog); }
    .modal-header h3 { font-size:1.1rem; font-weight:800; }
    .modal-close { width:30px; height:30px; border-radius:8px; background:var(--surface); border:1px solid var(--fog); display:flex; align-items:center; justify-content:center; font-size:.85rem; cursor:pointer; transition:all .18s; }
    .modal-close:hover { background:#fee2e2; color:#dc2626; }
    .modal-body { padding:1.5rem 1.75rem; }
    .modal-footer { display:flex; justify-content:flex-end; gap:.75rem; padding:1.25rem 1.75rem; border-top:1px solid var(--fog); }
    .btn-danger { background:#dc2626; color:#fff; } .btn-danger:hover { background:#b91c1c; }
    .delete-warning { text-align:center; padding:.5rem 0; }
    .dw-icon { font-size:2.5rem; margin-bottom:1rem; }
    .delete-warning p { font-size:.93rem; color:var(--ink-soft); margin-bottom:.4rem; }
    .dw-sub { font-size:.82rem; color:var(--muted); }

    .badge-blue { background:rgba(59,130,246,.12); color:#1d4ed8; }
    .badge-amber { background:rgba(245,158,11,.12); color:#b45309; }
    .search-bar-wrap { margin-bottom:1.25rem; }
    .loading-center { display:flex; align-items:center; gap:1rem; padding:3rem; color:var(--muted); }
    .spinner { width:24px; height:24px; border:2px solid var(--fog); border-top-color:var(--teal); border-radius:50%; animation:spin .8s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    @media(max-width:1024px){ .mini-stats{grid-template-columns:repeat(2,1fr);} }
    @media(max-width:640px){ .mini-stats{grid-template-columns:1fr 1fr;} .search-input{width:100%;} }

    /* FIX: navbar overflow cu multe tab-uri */
    :host ::ng-deep .navbar { flex-wrap: nowrap; overflow: hidden; }
    :host ::ng-deep .navbar-nav { overflow-x: auto; flex-shrink: 1; scrollbar-width: none; -ms-overflow-style: none; min-width: 0; }
    :host ::ng-deep .navbar-nav::-webkit-scrollbar { display: none; }
    :host ::ng-deep .navbar-nav .nav-link { font-size: .78rem; padding: .38rem .6rem; white-space: nowrap; flex-shrink: 0; }
    :host ::ng-deep .navbar-end { flex-shrink: 0; margin-left: .5rem; }
    :host ::ng-deep .navbar-end .nav-meta { display: none; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  tab = 'pacienti';
  pacienti: any[] = [];
  doctori: any[] = [];
  programari: any[] = [];
  abonamente: any[] = [];
  retete: any[] = [];
  trimiteri: any[] = [];
  plati: any[] = [];
  consultatii: any[] = [];
  statisticiPlati: any = null;
  searchP = ''; searchD = ''; searchProg = '';
  searchRetete = ''; searchTrimiteri = '';
  loadingTab = false;

  modalType: string | null = null;
  modalError = '';
  deleteTarget: any = null;
  deleteType = '';
  anulareProg: any = null;
  isProcessing = false;
  successMsg = '';
  errorMsg = '';

  createPacientForm: FormGroup;
  createDoctorForm: FormGroup;
  createProgramareForm: FormGroup;
  editPacientForm: FormGroup;
  editDoctorForm: FormGroup;
  editTarget: any = null;

  private base = environment.apiUrl;

  constructor(public auth: AuthService, private api: ApiService, private fb: FormBuilder, private http: HttpClient) {
    this.createPacientForm = this.fb.group({
      prenume: ['', Validators.required], nume: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      parola: ['', [Validators.required, Validators.minLength(8)]],
      telefon: [''], dataNastere: [''], cnp: [''], adresa: ['']
    });
    this.createDoctorForm = this.fb.group({
      prenume: ['', Validators.required], nume: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      parola: ['', [Validators.required, Validators.minLength(8)]],
      specialitate: ['MEDICINA_GENERALA', Validators.required]
    });
    this.editPacientForm = this.fb.group({
      prenume: ['', Validators.required], nume: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      telefon: [''], adresa: [''], abonamentStare: ['']
    });
    this.editDoctorForm = this.fb.group({
      prenume: ['', Validators.required], nume: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      specialitate: ['', Validators.required]
    });
    this.createProgramareForm = this.fb.group({
      pacientId: ['', Validators.required],
      doctorId: ['', Validators.required],
      dataOraStart: ['', Validators.required],
      durataMinute: ['30', Validators.required],
      simptom: ['Control periodic']
    });
  }

  get doctoriActivi(): any[] { return this.doctori.filter((d: any) => d['ACTIV'] === 1); }

  ngOnInit(): void { this.loadAll(); }

  loadAll(): void {
    this.api.getPacientiAdmin().subscribe(p => this.pacienti = p);
    this.api.getDoctori().subscribe(d => this.doctori = d);
    this.api.getProgramariAdmin().subscribe(p => this.programari = p);
    this.api.getAbonamenteExpirare().subscribe(a => this.abonamente = a);
  }

  tabLabel(): string {
    const m: Record<string,string> = {
      pacienti:'Pacienți', doctori:'Doctori', programari:'Programări astăzi',
      abonamente:'Abonamente care expiră', retete:'Rețete emise',
      trimiteri:'Trimiteri emise', plati:'Istoricul plăților',
      consultatii:'Consultatii finalizate', statistici:'Statistici'
    };
    return m[this.tab] || '';
  }

  switchTab(tab: string): void {
    this.tab = tab;
    if (tab === 'retete' && this.retete.length === 0) {
      this.loadingTab = true;
      this.api.getReteteleAdmin().subscribe({ next: d => { this.retete = d; this.loadingTab = false; }, error: () => this.loadingTab = false });
    }
    if (tab === 'trimiteri' && this.trimiteri.length === 0) {
      this.loadingTab = true;
      this.api.getTrimiteriAdmin().subscribe({ next: d => { this.trimiteri = d; this.loadingTab = false; }, error: () => this.loadingTab = false });
    }
    if (tab === 'plati' && this.plati.length === 0) {
      this.loadingTab = true;
      this.api.getPlatiAdmin().subscribe({ next: d => { this.plati = d; this.loadingTab = false; } });
      this.api.getStatisticiPlati().subscribe({ next: d => { this.statisticiPlati = d; this.loadingTab = false; }, error: () => this.loadingTab = false });
    }
    if (tab === 'consultatii' && this.consultatii.length === 0) {
      this.loadingTab = true;
      this.api.getConsultatiiAdmin().subscribe({ next: d => { this.consultatii = d; this.loadingTab = false; }, error: () => this.loadingTab = false });
    }
  }

  filtrateRetete(): any[] {
    const s = this.searchRetete.toLowerCase();
    return this.retete.filter(r => !s || (r['pacientNume']||'').toLowerCase().includes(s) || (r['diagnosticAsociat']||'').toLowerCase().includes(s) || (r['doctorNume']||'').toLowerCase().includes(s));
  }

  filtrateTrimiteri(): any[] {
    const s = this.searchTrimiteri.toLowerCase();
    return this.trimiteri.filter(t => !s || (t['pacientNume']||'').toLowerCase().includes(s) || (t['destinatie']||'').toLowerCase().includes(s) || (t['doctorNume']||'').toLowerCase().includes(s));
  }

  tipTrimitereClass(tip: string): string {
    return {SPITAL:'badge-red',SPECIALIST:'badge-blue',INVESTIGATIE:'badge-amber'}[tip] || '';
  }

  urgentaClass(u: string): string {
    return {NORMAL:'badge-green',URGENT:'badge-amber',URGENTA_MAXIMA:'badge-red'}[u] || '';
  }

  decizieClass(d: string): string {
    return {RETETA:'badge-green',TRIMITERE:'badge-blue',SPITAL:'badge-red',RECOMANDARI:'badge-amber'}[d] || 'badge-amber';
  }

  filtreaza(items: any[], s: string, fields: string[]): any[] {
    if (!s) return items;
    const q = s.toLowerCase();
    return items.filter(i => fields.some(f => (i[f] || '').toLowerCase().includes(q)));
  }

  openModal(type: string, target?: any): void {
    this.modalType = type; this.modalError = '';
    if (type === 'edit-pacient' && target) {
      this.editTarget = target;
      this.editPacientForm.patchValue({ prenume: target['PRENUME']||'', nume: target['NUME']||'', email: target['EMAIL']||'', telefon: target['TELEFON']||'', adresa: target['ADRESA']||'', abonamentStare: target['ABONAMENT_STARE']||'INACTIV' });
    }
    if (type === 'edit-doctor' && target) {
      this.editTarget = target;
      this.editDoctorForm.patchValue({ prenume: target['PRENUME']||'', nume: target['NUME']||'', email: target['EMAIL']||'', specialitate: target['SPECIALITATE']||'MEDICINA_GENERALA' });
    }
  }

  closeModal(): void {
    this.modalType = null; this.deleteTarget = null; this.anulareProg = null;
    this.isProcessing = false; this.modalError = '';
    this.createPacientForm.reset(); this.createDoctorForm.reset({ specialitate: 'MEDICINA_GENERALA' });
    this.createProgramareForm.reset({ durataMinute: '30', simptom: 'Control periodic' });
  }

  confirmDelete(type: string, target: any): void { this.deleteType = type; this.deleteTarget = target; this.modalType = 'delete-confirm'; }

  executeDelete(): void {
    if (!this.deleteTarget) return;
    this.isProcessing = true;
    const id = this.deleteTarget['ID'] || this.deleteTarget['id'];
    const url = this.deleteType === 'pacient' ? `${this.base}/admin/pacienti/${id}` : `${this.base}/admin/doctori/${id}`;
    this.http.delete(url).subscribe({
      next: () => { this.isProcessing = false; this.closeModal(); this.showSuccess('Contul a fost șters.'); this.loadAll(); },
      error: () => { this.isProcessing = false; this.modalError = 'Eroare la ștergere.'; }
    });
  }

  confirmAnulareProgramare(p: any): void { this.anulareProg = p; this.modalType = 'anulare-programare'; }

  anuleazaProgramare(): void {
    if (!this.anulareProg) return;
    this.isProcessing = true;
    const id = this.anulareProg['PROGRAMARE_ID'] || this.anulareProg['programareId'];
    this.http.patch(`${this.base}/admin/programari/${id}/anuleaza`, {}).subscribe({
      next: () => {
        this.anulareProg['PROGRAMARE_STARE'] = 'ANULATA';
        this.isProcessing = false; this.closeModal();
        this.showSuccess('Programare anulată.');
      },
      error: () => { this.isProcessing = false; this.modalError = 'Eroare la anulare.'; }
    });
  }

  toggleDoctorStatus(d: any): void {
    const id = d['ID'] || d['id'];
    const newStatus = d['ACTIV'] === 1 ? 0 : 1;
    this.http.patch(`${this.base}/admin/doctori/${id}/status`, { activ: newStatus }).subscribe({
      next: () => { d['ACTIV'] = newStatus; this.showSuccess(`Doctor ${newStatus === 1 ? 'activat' : 'dezactivat'}.`); },
      error: () => { this.errorMsg = 'Eroare la schimbarea statusului.'; setTimeout(() => this.errorMsg = '', 3000); }
    });
  }

  createPacient(): void {
    if (this.createPacientForm.invalid) return;
    this.isProcessing = true; this.modalError = '';
    this.http.post(`${this.base}/admin/pacienti`, { ...this.createPacientForm.value, tip: 'PACIENT' }).subscribe({
      next: () => { this.isProcessing = false; this.closeModal(); this.showSuccess('Pacient creat cu succes.'); this.loadAll(); },
      error: (e: any) => { this.isProcessing = false; this.modalError = e.error?.mesaj || e.error?.message || 'Eroare la creare.'; }
    });
  }

  createDoctor(): void {
    if (this.createDoctorForm.invalid) return;
    this.isProcessing = true; this.modalError = '';
    this.http.post(`${this.base}/admin/doctori`, { ...this.createDoctorForm.value, tip: 'DOCTOR' }).subscribe({
      next: () => { this.isProcessing = false; this.closeModal(); this.showSuccess('Doctor creat cu succes.'); this.loadAll(); },
      error: (e: any) => { this.isProcessing = false; this.modalError = e.error?.mesaj || e.error?.message || 'Eroare la creare.'; }
    });
  }

  saveEditPacient(): void {
    if (this.editPacientForm.invalid || !this.editTarget) return;
    this.isProcessing = true; this.modalError = '';
    const id = this.editTarget['ID'] || this.editTarget['id'];
    this.http.put(`${this.base}/admin/pacienti/${id}`, this.editPacientForm.value).subscribe({
      next: () => { this.isProcessing = false; this.closeModal(); this.showSuccess('Date actualizate.'); this.loadAll(); },
      error: (e: any) => { this.isProcessing = false; this.modalError = e.error?.mesaj || 'Eroare la salvare.'; }
    });
  }

  saveEditDoctor(): void {
    if (this.editDoctorForm.invalid || !this.editTarget) return;
    this.isProcessing = true; this.modalError = '';
    const id = this.editTarget['ID'] || this.editTarget['id'];
    this.http.put(`${this.base}/admin/doctori/${id}`, this.editDoctorForm.value).subscribe({
      next: () => { this.isProcessing = false; this.closeModal(); this.showSuccess('Date actualizate.'); this.loadAll(); },
      error: (e: any) => { this.isProcessing = false; this.modalError = e.error?.mesaj || 'Eroare la salvare.'; }
    });
  }

  createProgramare(): void {
    if (this.createProgramareForm.invalid) return;
    this.isProcessing = true; this.modalError = '';
    const val = this.createProgramareForm.value;
    // Convertim datetime-local (YYYY-MM-DDTHH:MM) in formatul asteptat de backend
    const dataOra = val.dataOraStart.replace('T', ' ').substring(0, 16);
    this.http.post(`${this.base}/admin/programari`, {
      pacientId: val.pacientId,
      doctorId: val.doctorId,
      dataOraStart: dataOra,
      durataMinute: parseInt(val.durataMinute),
      simptom: val.simptom || 'Control periodic'
    }).subscribe({
      next: () => {
        this.isProcessing = false; this.closeModal();
        this.showSuccess('Programare creată cu succes.');
        this.loadAll();
      },
      error: (e: any) => {
        this.isProcessing = false;
        this.modalError = e.error?.mesaj || e.error?.message || 'Eroare la creare.';
      }
    });
  }

  private showSuccess(msg: string): void { this.successMsg = msg; setTimeout(() => this.successMsg = '', 4000); }
}