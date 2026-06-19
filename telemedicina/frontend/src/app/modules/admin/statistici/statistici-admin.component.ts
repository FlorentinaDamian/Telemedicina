import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-statistici-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  template: `
<div class="stats-wrap">
  <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se calculează statisticile...</span></div>
  <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

  <div *ngIf="!isLoading && stats">
    <!-- KPI Grid -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon">👥</div>
        <div class="kpi-val">{{ stats.general['totalPacienti'] }}</div>
        <div class="kpi-label">Pacienți totali</div>
        <div class="kpi-sub">din care {{ stats.general['totalCopii'] }} copii</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">🩺</div>
        <div class="kpi-val">{{ stats.general['doctoriActivi'] }}</div>
        <div class="kpi-label">Doctori activi</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-icon">📋</div>
        <div class="kpi-val">{{ stats.general['consultatiiFinalizate'] }}</div>
        <div class="kpi-label">Consultatii finalizate</div>
      </div>
      <div class="kpi-card kpi-teal">
        <div class="kpi-icon">💊</div>
        <div class="kpi-val">{{ stats.general['totalRetete'] }}</div>
        <div class="kpi-label">Rețete emise</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">↗</div>
        <div class="kpi-val">{{ stats.general['totalTrimiteri'] }}</div>
        <div class="kpi-label">Trimiteri</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-icon">💰</div>
        <div class="kpi-val">{{ stats.general['venituriTotale'] | number:'1.0-0' }}</div>
        <div class="kpi-label">Venituri RON</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon">📅</div>
        <div class="kpi-val">{{ stats.general['programariActive'] }}</div>
        <div class="kpi-label">Programări active</div>
        <div class="kpi-sub">{{ stats.general['programariAnulate'] }} anulate</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-icon">🔑</div>
        <div class="kpi-val">{{ stats.general['abonamenteActive'] }}</div>
        <div class="kpi-label">Abonamente active</div>
      </div>
    </div>

    <div class="stats-row">
      <!-- Consultatii pe stare -->
      <div class="card stat-card-big">
        <h3>Consultatii pe stare</h3>
        <div class="bar-list">
          <div *ngFor="let s of stats.consultatiiPeStare" class="bar-item">
            <div class="bar-label">{{ stareLabel(s['stare']) }}</div>
            <div class="bar-track">
              <div class="bar-fill" [ngClass]="stareClass(s['stare'])"
                   [style.width]="percent(s['numar'], maxStare()) + '%'"></div>
            </div>
            <div class="bar-val">{{ s['numar'] }}</div>
          </div>
        </div>
      </div>

      <!-- Top doctori -->
      <div class="card stat-card-big">
        <h3>Top doctori</h3>
        <div class="rank-list">
          <div *ngFor="let d of stats.topDoctori; let i = index" class="rank-item">
            <div class="rank-nr">{{ i + 1 }}</div>
            <div class="rank-info">
              <div class="rank-name">{{ d['doctorNume'] }}</div>
              <div class="rank-sub">{{ d['specialitate'] }}</div>
            </div>
            <div class="rank-val">{{ d['consultatii'] }} <span class="rank-unit">cons.</span></div>
          </div>
          <div *ngIf="stats.topDoctori.length === 0" class="empty-small">Nicio consultație înregistrată</div>
        </div>
      </div>
    </div>

    <div class="stats-row">
      <!-- Abonamente pe tip -->
      <div class="card stat-card-big">
        <h3>Abonamente</h3>
        <div class="ab-grid">
          <div *ngFor="let a of stats.abonamenteTip" class="ab-item">
            <div class="ab-tip">{{ a['tip'] }}</div>
            <div class="ab-stare-badge" [ngClass]="abStareClass(a['stare'])">{{ a['stare'] }}</div>
            <div class="ab-nr">{{ a['numar'] }}</div>
          </div>
        </div>
      </div>

      <!-- Afectiuni frecvente -->
      <div class="card stat-card-big">
        <h3>Afecțiuni cronice frecvente</h3>
        <div class="bar-list">
          <div *ngFor="let a of stats.afectiuniFrecvente" class="bar-item">
            <div class="bar-label">{{ a['categorie'] }}</div>
            <div class="bar-track">
              <div class="bar-fill bar-teal"
                   [style.width]="percent(a['numar'], maxAfectiune()) + '%'"></div>
            </div>
            <div class="bar-val">{{ a['numar'] }}</div>
          </div>
          <div *ngIf="stats.afectiuniFrecvente.length === 0" class="empty-small">Nicio afecțiune înregistrată</div>
        </div>
      </div>
    </div>

    <!-- Activitate saptamana -->
    <div class="card" style="padding:1.5rem;margin-top:1.25rem">
      <h3 style="margin-bottom:1rem">Activitate — ultimele 7 zile</h3>
      <div *ngIf="stats.activitateSaptamana.length === 0" class="empty-small">Nicio activitate în ultima săptămână</div>
      <div class="activitate-list">
        <div *ngFor="let a of stats.activitateSaptamana" class="activitate-item">
          <div class="act-data">{{ a['data'] | date:'EEE d MMM' }}</div>
          <div class="act-bar-wrap">
            <div class="act-bar"
                 [style.width]="percent(a['consultatiiNoi'], maxActivitate()) + '%'"></div>
          </div>
          <div class="act-nr">{{ a['consultatiiNoi'] }} cereri</div>
        </div>
      </div>
    </div>

    <!-- Programari pe interval -->
    <div class="card" style="padding:1.5rem;margin-top:1.25rem">
      <div class="interval-header">
        <h3>Programări pe interval</h3>
        <div class="interval-controls">
          <label>Ultimele</label>
          <select [(ngModel)]="zileInterval" (change)="incarcaProgramari()" class="select-sm">
            <option [value]="7">7 zile</option>
            <option [value]="30">30 zile</option>
            <option [value]="90">90 zile</option>
            <option [value]="365">1 an</option>
          </select>
        </div>
      </div>
      <div *ngIf="loadingProg" class="loading-inline"><div class="spinner-sm"></div> Se încarcă...</div>
      <div *ngIf="!loadingProg && programari.length === 0" class="empty-small">Nicio programare în intervalul selectat</div>
      <div *ngIf="!loadingProg && programari.length > 0" class="prog-table-wrap">
        <table class="data-table">
          <thead><tr><th>Data</th><th>Pacient</th><th>Doctor</th><th>Simptom</th><th>Complexitate</th><th>Stare</th></tr></thead>
          <tbody>
            <tr *ngFor="let p of programari">
              <td>{{ p['dataOraStart'] | date:'d MMM, HH:mm' }}</td>
              <td>{{ p['pacientNume'] }}</td>
              <td>{{ p['doctorNume'] }}<br><small class="muted">{{ p['specialitate'] }}</small></td>
              <td>{{ p['simptom1'] }}</td>
              <td><span class="badge" [ngClass]="complexClass(p['nivelComplexitate'])">{{ complexLabel(p['nivelComplexitate']) }}</span></td>
              <td><span class="badge" [ngClass]="stareProgClass(p['stare'])">{{ p['stare'] }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .stats-wrap { }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px,1fr)); gap: 1rem; margin-bottom: 1.25rem; }
    .kpi-card { background: var(--white); border: 1px solid var(--fog); border-radius: 14px; padding: 1.1rem 1.25rem; box-shadow: var(--s1); }
    .kpi-card.kpi-green { border-left: 3px solid var(--green); }
    .kpi-card.kpi-teal { border-left: 3px solid var(--teal); }
    .kpi-card.kpi-amber { border-left: 3px solid var(--amber); }
    .kpi-icon { font-size: 1.4rem; margin-bottom: .35rem; }
    .kpi-val { font-size: 1.9rem; font-weight: 800; color: var(--ink); line-height: 1; }
    .kpi-label { font-size: .8rem; font-weight: 600; color: var(--ink-soft); margin-top: .3rem; }
    .kpi-sub { font-size: .75rem; color: var(--muted); margin-top: .15rem; }
    .stats-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.25rem; }
    .stat-card-big { padding: 1.25rem; }
    .stat-card-big h3 { font-size: 1rem; font-weight: 700; margin-bottom: 1rem; }
    .bar-list { display: flex; flex-direction: column; gap: .7rem; }
    .bar-item { display: grid; grid-template-columns: 130px 1fr 40px; align-items: center; gap: .6rem; }
    .bar-label { font-size: .82rem; color: var(--ink-soft); white-space: nowrap; }
    .bar-track { background: var(--fog); border-radius: 4px; height: 8px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 4px; transition: width .5s ease; min-width: 3px; }
    .bar-val { font-size: .82rem; font-weight: 700; color: var(--ink); text-align: right; }
    .bar-green { background: var(--green); }
    .bar-amber { background: var(--amber); }
    .bar-rose { background: var(--rose); }
    .bar-teal { background: var(--teal); }
    .bar-blue { background: var(--blue); }
    .bar-gray { background: var(--subtle); }
    .rank-list { display: flex; flex-direction: column; gap: .6rem; }
    .rank-item { display: flex; align-items: center; gap: .75rem; padding: .5rem; border-radius: 8px; background: var(--surface); }
    .rank-nr { width: 22px; height: 22px; background: var(--teal-glow); color: var(--teal-dark); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: .75rem; font-weight: 700; flex-shrink: 0; }
    .rank-info { flex: 1; }
    .rank-name { font-size: .88rem; font-weight: 600; }
    .rank-sub { font-size: .75rem; color: var(--muted); }
    .rank-val { font-size: 1.1rem; font-weight: 800; color: var(--teal-dark); }
    .rank-unit { font-size: .7rem; font-weight: 400; color: var(--muted); }
    .ab-grid { display: flex; flex-wrap: wrap; gap: .6rem; }
    .ab-item { display: flex; align-items: center; gap: .5rem; background: var(--surface); border-radius: 8px; padding: .5rem .75rem; }
    .ab-tip { font-size: .82rem; font-weight: 700; }
    .ab-nr { font-size: 1rem; font-weight: 800; margin-left: .25rem; }
    .ab-activ { background: rgba(16,201,126,.1); color: #065f46; }
    .ab-expirat { background: var(--fog); color: var(--muted); }
    .ab-suspendat { background: rgba(245,158,11,.1); color: #b45309; }
    .activitate-list { display: flex; flex-direction: column; gap: .5rem; }
    .activitate-item { display: grid; grid-template-columns: 120px 1fr 80px; align-items: center; gap: .75rem; }
    .act-data { font-size: .82rem; color: var(--muted); }
    .act-bar-wrap { background: var(--fog); border-radius: 4px; height: 10px; overflow: hidden; }
    .act-bar { height: 100%; background: var(--teal); border-radius: 4px; transition: width .5s ease; min-width: 3px; }
    .act-nr { font-size: .82rem; font-weight: 600; color: var(--ink-soft); text-align: right; }
    .interval-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem; }
    .interval-header h3 { font-size: 1rem; font-weight: 700; }
    .interval-controls { display: flex; align-items: center; gap: .5rem; font-size: .85rem; color: var(--muted); }
    .select-sm { width: 110px; padding: .35rem .65rem; font-size: .82rem; }
    .prog-table-wrap { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: .85rem; }
    .data-table th { background: var(--surface); padding: .6rem .9rem; text-align: left; font-size: .75rem; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .4px; border-bottom: 1px solid var(--fog); }
    .data-table td { padding: .7rem .9rem; border-bottom: 1px solid var(--fog); vertical-align: middle; }
    .data-table tr:last-child td { border-bottom: none; }
    .muted { color: var(--muted); font-size: .78rem; }
    .empty-small { color: var(--muted); font-size: .85rem; font-style: italic; padding: .5rem 0; }
    .loading-inline { font-size: .82rem; color: var(--muted); display: flex; align-items: center; gap: .5rem; padding: .5rem 0; }
    .spinner-sm { width: 16px; height: 16px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    .c-simplu { background: rgba(16,201,126,.1); color: #065f46; }
    .c-mediu { background: rgba(245,158,11,.15); color: #b45309; }
    .c-complex { background: rgba(240,66,99,.1); color: #be123c; }
    .s-confirmata { background: rgba(16,201,126,.1); color: #065f46; }
    .s-anulata { background: rgba(240,66,99,.1); color: #be123c; }
    .s-finalizata { background: rgba(59,130,246,.1); color: #1d4ed8; }
    .s-asteptare { background: var(--fog); color: var(--muted); }
    .loading-center { display: flex; align-items: center; gap: 1rem; padding: 3rem; color: var(--muted); }
    .spinner { width: 24px; height: 24px; border: 2px solid var(--fog); border-top-color: var(--teal); border-radius: 50%; animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .alert { padding: .85rem 1.1rem; border-radius: 10px; margin-bottom: 1.25rem; font-size: .9rem; }
    .alert-error { background: rgba(240,66,99,.08); color: #be123c; border: 1px solid rgba(240,66,99,.2); }
    .card { background: var(--white); border-radius: 14px; box-shadow: var(--s1); border: 1px solid var(--fog); }
    @media (max-width: 768px) { .stats-row { grid-template-columns: 1fr; } }
  `]
})
export class StatisticiAdminComponent implements OnInit {
  stats: any = null;
  programari: any[] = [];
  isLoading = true;
  loadingProg = false;
  errorMsg = '';
  zileInterval = 30;

  constructor(public auth: AuthService, private api: ApiService) {}

  ngOnInit() {
    this.api.getStatisticiAdmin().subscribe({
      next: data => { this.stats = data; this.isLoading = false; this.incarcaProgramari(); },
      error: err => { this.errorMsg = err.message; this.isLoading = false; }
    });
  }

  incarcaProgramari() {
    this.loadingProg = true;
    this.api.getProgramariInterval(this.zileInterval).subscribe({
      next: data => { this.programari = data; this.loadingProg = false; },
      error: () => { this.loadingProg = false; }
    });
  }

  percent(val: number, max: number): number { return max > 0 ? Math.max(3, Math.round((val / max) * 100)) : 3; }

  maxStare(): number { return Math.max(...(this.stats?.consultatiiPeStare || []).map((s: any) => Number(s['numar']) || 0), 1); }
  maxAfectiune(): number { return Math.max(...(this.stats?.afectiuniFrecvente || []).map((a: any) => Number(a['numar']) || 0), 1); }
  maxActivitate(): number { return Math.max(...(this.stats?.activitateSaptamana || []).map((a: any) => Number(a['consultatiiNoi']) || 0), 1); }

  stareLabel(s: string): string {
    const m: Record<string, string> = { IN_EVALUARE: 'În evaluare', PROGRAMAT: 'Programat', FINALIZAT: 'Finalizat', URGENTA: 'Urgență', RETETA_AUTO: 'Rețetă auto' };
    return m[s] || s;
  }

  stareClass(s: string): string {
    const m: Record<string, string> = { FINALIZAT: 'bar-green', PROGRAMAT: 'bar-blue', IN_EVALUARE: 'bar-amber', URGENTA: 'bar-rose', RETETA_AUTO: 'bar-teal' };
    return m[s] || 'bar-gray';
  }

  abStareClass(s: string): string {
    const m: Record<string, string> = { ACTIV: 'ab-activ', EXPIRAT: 'ab-expirat', SUSPENDAT: 'ab-suspendat' };
    return m[s] || '';
  }

  complexLabel(n: number): string { return n === 1 ? 'Simplu' : n === 2 ? 'Mediu' : 'Complex'; }
  complexClass(n: number): string { return n === 1 ? 'c-simplu' : n === 2 ? 'c-mediu' : 'c-complex'; }

  stareProgClass(s: string): string {
    const m: Record<string, string> = { CONFIRMATA: 's-confirmata', ANULATA: 's-anulata', FINALIZATA: 's-finalizata', IN_ASTEPTARE: 's-asteptare' };
    return m[s] || '';
  }
}
