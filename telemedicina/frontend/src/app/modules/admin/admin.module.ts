
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/core';
import { AuthService } from '../../core/services/core';

@Component({
  selector: 'app-admin-dashboard',
  template: `
<div class="layout">
  <nav class="sidebar">
    <h2>Telemedicina</h2>
    <p class="sub">Admin</p>
    <ul>
      <li><a (click)="tab='pacienti'" [class.active]="tab==='pacienti'">Pacienti</a></li>
      <li><a (click)="tab='doctori'" [class.active]="tab==='doctori'">Doctori</a></li>
      <li><a (click)="tab='programari'" [class.active]="tab==='programari'">Programari</a></li>
      <li><a (click)="tab='abonamente'" [class.active]="tab==='abonamente'">Abonamente expirare</a></li>
      <li><a (click)="auth.logout()" class="logout">Iesire</a></li>
    </ul>
  </nav>
  <main class="content">

    <!-- Pacienti -->
    <div *ngIf="tab === 'pacienti'">
      <h2>Pacienti ({{ pacienti.length }})</h2>
      <input class="search" [(ngModel)]="searchPacient" placeholder="Cauta dupa nume...">
      <table>
        <thead><tr><th>Nume</th><th>Varsta</th><th>Email</th><th>Abonament</th><th>Expira</th></tr></thead>
        <tbody>
          <tr *ngFor="let p of pacienti | adminFilter:searchPacient:['NUME','PRENUME','EMAIL']">
            <td>{{ p.PRENUME }} {{ p.NUME }} <span *ngIf="p.ESTE_COPIL" class="badge-copil">Copil</span></td>
            <td>{{ p.VARSTA }}</td>
            <td>{{ p.EMAIL }}</td>
            <td><span class="badge" [class.activ]="p.ABONAMENT_STARE==='ACTIV'" [class.inactiv]="p.ABONAMENT_STARE!=='ACTIV'">{{ p.ABONAMENT_STARE || '-' }}</span></td>
            <td>{{ p.ABONAMENT_EXPIRA | date:'dd.MM.yyyy' }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Doctori -->
    <div *ngIf="tab === 'doctori'">
      <h2>Doctori ({{ doctori.length }})</h2>
      <table>
        <thead><tr><th>Nume</th><th>Specialitate</th><th>Email</th><th>Activ</th></tr></thead>
        <tbody>
          <tr *ngFor="let d of doctori">
            <td>{{ d.PRENUME }} {{ d.NUME }}</td>
            <td>{{ d.SPECIALITATE }}</td>
            <td>{{ d.EMAIL }}</td>
            <td><span class="badge" [class.activ]="d.ACTIV===1">{{ d.ACTIV === 1 ? 'Activ' : 'Inactiv' }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Programari azi -->
    <div *ngIf="tab === 'programari'">
      <h2>Programari de astazi</h2>
      <table>
        <thead><tr><th>Ora</th><th>Pacient</th><th>Doctor</th><th>Nivel</th><th>Simptome</th><th>Stare</th></tr></thead>
        <tbody>
          <tr *ngFor="let pr of programari">
            <td>{{ pr.DATA_ORA_START | date:'HH:mm' }}</td>
            <td>{{ pr.PACIENT_NUME }}</td>
            <td>{{ pr.DOCTOR_NUME }}</td>
            <td>
              <span class="nivel nivel-{{ pr.NIVEL_COMPLEXITATE }}">
                {{ pr.NIVEL_COMPLEXITATE === 1 ? 'Simplu' : pr.NIVEL_COMPLEXITATE === 2 ? 'Mediu' : 'Complex' }}
              </span>
            </td>
            <td>{{ pr.SIMPTOM_1 }}<span *ngIf="pr.SIMPTOM_2">, {{ pr.SIMPTOM_2 }}</span></td>
            <td>{{ pr.PROGRAMARE_STARE }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Abonamente expirare -->
    <div *ngIf="tab === 'abonamente'">
      <h2>Abonamente ce expira in 7 zile</h2>
      <div *ngIf="abonamente.length === 0" class="empty">Niciun abonament nu expira in urmatoarele 7 zile.</div>
      <table *ngIf="abonamente.length > 0">
        <thead><tr><th>Pacient</th><th>Email</th><th>Tip</th><th>Expira</th><th>Zile ramase</th></tr></thead>
        <tbody>
          <tr *ngFor="let a of abonamente" [class.urgent]="a.ZILE_RAMASE <= 2">
            <td>{{ a.PACIENT_NUME }}</td>
            <td>{{ a.EMAIL }}</td>
            <td>{{ a.TIP }}</td>
            <td>{{ a.DATA_EXPIRARE | date:'dd.MM.yyyy' }}</td>
            <td>{{ a.ZILE_RAMASE }}</td>
          </tr>
        </tbody>
      </table>
    </div>

  </main>
</div>`,
  styles: [`
.layout { display:grid; grid-template-columns:220px 1fr; min-height:100vh; }
.sidebar { background:#1a1f36; color:#fff; padding:1.5rem 1rem; }
.sidebar h2 { font-size:1.1rem; color:#60a5fa; margin-bottom:0; }
.sub { font-size:.75rem; color:#64748b; margin:0 0 1.5rem; }
.sidebar ul { list-style:none; padding:0; }
.sidebar a { display:block; padding:.5rem .75rem; border-radius:8px; color:#cbd5e1; cursor:pointer; }
.sidebar a.active { background:#2d3748; color:#fff; }
.sidebar a.logout { color:#f87171; }
.content { padding:2rem; background:#f8fafc; overflow:auto; }
h2 { color:#111827; margin-bottom:1rem; }
.search { padding:.5rem .8rem; border:1px solid #d1d5db; border-radius:8px; margin-bottom:1rem; width:300px; }
table { width:100%; border-collapse:collapse; background:#fff; border-radius:8px; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,.06); }
th { text-align:left; padding:.75rem 1rem; background:#f9fafb; font-size:.8rem; color:#6b7280; text-transform:uppercase; letter-spacing:.5px; }
td { padding:.7rem 1rem; border-top:1px solid #f3f4f6; font-size:.9rem; }
tr.urgent td { background:#fef2f2; }
.badge { padding:.15rem .5rem; border-radius:4px; font-size:.75rem; font-weight:500; }
.badge.activ { background:#d1fae5; color:#065f46; }
.badge.inactiv { background:#fee2e2; color:#991b1b; }
.badge-copil { background:#e0e7ff; color:#3730a3; padding:.1rem .4rem; border-radius:4px; font-size:.7rem; margin-left:.4rem; }
.nivel { padding:.15rem .5rem; border-radius:4px; font-size:.75rem; }
.nivel-1 { background:#d1fae5; color:#065f46; }
.nivel-2 { background:#fef3c7; color:#92400e; }
.nivel-3 { background:#fee2e2; color:#991b1b; }
.empty { color:#9ca3af; }
  `]
})
class AdminDashboardComponent implements OnInit {
  tab = 'pacienti';
  pacienti: any[] = [];
  doctori: any[] = [];
  programari: any[] = [];
  abonamente: any[] = [];
  searchPacient = '';

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit(): void {
    this.api.getPacientiAdmin().subscribe(p => this.pacienti = p);
    this.api.getDoctori().subscribe(d => this.doctori = d);
    this.api.getProgramariAdmin ? this.api.getProgramariAdmin().subscribe(p => this.programari = p) : null;
    this.api.getAbonamenteExpirare().subscribe(a => this.abonamente = a);
  }
}

import { Pipe, PipeTransform } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Pipe({ name: 'adminFilter' })
class AdminFilterPipe implements PipeTransform {
  transform(items: any[], search: string, fields: string[]): any[] {
    if (!search) return items;
    const s = search.toLowerCase();
    return items.filter(item => fields.some(f => (item[f] || '').toLowerCase().includes(s)));
  }
}

const routes: Routes = [
  { path: 'dashboard', component: AdminDashboardComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];

@NgModule({
  declarations: [AdminDashboardComponent, AdminFilterPipe],
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule.forChild(routes)]
})
export class AdminModule {}
