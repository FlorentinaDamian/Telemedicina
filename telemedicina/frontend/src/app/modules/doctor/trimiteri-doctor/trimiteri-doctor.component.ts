// ============================================================
// trimiteri-doctor.component.ts
// Salvati in: src/app/modules/doctor/trimiteri-doctor/trimiteri-doctor.component.ts
// ============================================================
import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-trimiteri-doctor',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, FormsModule, DatePipe],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <div class="navbar-brand"><div class="brand-mark">+</div>TeleMedicina</div>
    <div class="navbar-nav">
      <a routerLink="/doctor/agenda" routerLinkActive="active" class="nav-link"><span class="nav-icon">◷</span> Agendă</a>
      <a routerLink="/doctor/consultatii" routerLinkActive="active" class="nav-link"><span class="nav-icon">♥</span> Consultatii</a>
      <a routerLink="/doctor/retete" routerLinkActive="active" class="nav-link"><span class="nav-icon">◉</span> Rețete</a>
      <a routerLink="/doctor/trimiteri" routerLinkActive="active" class="nav-link"><span class="nav-icon">↗</span> Trimiteri</a>
      <a routerLink="/doctor/program" routerLinkActive="active" class="nav-link"><span class="nav-icon">📅</span> Program</a>
    </div>
    <div class="navbar-end"><button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button></div>
  </nav>
  <div class="page-content">
    <div class="page-header">
      <h1>Trimiteri emise</h1>
      <p>{{ filtrate().length }} din {{ trimiteri.length }} trimiteri</p>
    </div>
    <div class="search-bar">
      <input [(ngModel)]="search" placeholder="🔍 Caută după pacient, destinație..." class="search-input"/>
      <select [(ngModel)]="filtruTip" class="select-filter">
        <option value="">Toate tipurile</option>
        <option value="SPITAL">Spital</option>
        <option value="SPECIALIST">Specialist</option>
        <option value="INVESTIGATIE">Investigație</option>
      </select>
    </div>
    <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>
    <div *ngIf="isLoading" class="loading-center"><div class="spinner"></div><span>Se încarcă...</span></div>
    <div *ngIf="!isLoading && filtrate().length === 0" class="card empty-state">
      <div class="empty-icon">📋</div><h3>Nicio trimitere</h3>
      <p>Trimiterile emise la finalizarea consultațiilor apar aici.</p>
    </div>
    <div class="trimiteri-list" *ngIf="!isLoading && filtrate().length > 0">
      <div *ngFor="let t of filtrate()" class="trimitere-card card">
        <div class="t-header">
          <div>
            <div class="t-pacient">{{ t.pacientNume }} <span class="muted">· {{ t.varsta }} ani</span></div>
            <div class="t-data">{{ t.emisaLa | date:'d MMM yyyy' }}</div>
          </div>
          <div class="t-badges">
            <span class="badge" [ngClass]="tipClass(t.tip)">{{ tipLabel(t.tip) }}</span>
            <span class="badge" [ngClass]="urgClass(t.urgenta)">{{ urgLabel(t.urgenta) }}</span>
          </div>
        </div>
        <div *ngIf="t.destinatie" class="t-dest"><strong>→ {{ t.destinatie }}</strong></div>
        <div *ngIf="t.motiv" class="t-motiv">{{ t.motiv }}</div>
      </div>
    </div>
  </div>
</div>`,
  styles: [`
    .search-bar{display:flex;gap:1rem;margin-bottom:1.25rem}.search-input{flex:1}.select-filter{width:180px;flex-shrink:0}
    .trimiteri-list{display:flex;flex-direction:column;gap:.75rem}
    .trimitere-card{padding:1.1rem;border-left:3px solid var(--fog)}
    .t-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:.5rem}
    .t-pacient{font-weight:700;font-size:.92rem}.t-data{font-size:.78rem;color:var(--muted);margin-top:.15rem}
    .t-badges{display:flex;gap:.35rem;flex-wrap:wrap}
    .t-dest{font-size:.9rem;margin-bottom:.3rem}.t-motiv{font-size:.85rem;color:var(--ink-soft);line-height:1.5}
    .muted{color:var(--muted);font-weight:400}
    .tip-spital{background:rgba(240,66,99,.1);color:#be123c}
    .tip-specialist{background:rgba(59,130,246,.1);color:#1d4ed8}
    .tip-investigatie{background:rgba(245,158,11,.1);color:#b45309}
    .urg-normal{background:var(--fog);color:var(--ink-soft)}
    .urg-urgent{background:rgba(245,158,11,.15);color:#b45309}
    .urg-max{background:rgba(240,66,99,.15);color:#be123c}
    .empty-state{text-align:center;padding:3.5rem}.empty-icon{font-size:3rem;margin-bottom:1rem}
    .loading-center{display:flex;align-items:center;gap:1rem;padding:3rem;color:var(--muted)}
    .spinner{width:24px;height:24px;border:2px solid var(--fog);border-top-color:var(--teal);border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    .alert{padding:.85rem 1.1rem;border-radius:10px;margin-bottom:1.25rem;font-size:.9rem}
    .alert-error{background:rgba(240,66,99,.08);color:#be123c;border:1px solid rgba(240,66,99,.2)}
    .card{background:var(--white);border-radius:14px;box-shadow:var(--s1);border:1px solid var(--fog)}
  `]
})
export class TrimiteriDoctorComponent implements OnInit {
  trimiteri: any[] = []; isLoading = true; errorMsg = ''; search = ''; filtruTip = '';
  constructor(public auth: AuthService, private api: ApiService) {}
  ngOnInit() { this.api.getTrimiteriDoctor().subscribe({ next: d => { this.trimiteri = d; this.isLoading = false; }, error: e => { this.errorMsg = e.message; this.isLoading = false; } }); }
  filtrate() {
    const s = this.search.toLowerCase();
    return this.trimiteri.filter(t => (!s || (t.pacientNume||'').toLowerCase().includes(s) || (t.destinatie||'').toLowerCase().includes(s)) && (!this.filtruTip || t.tip === this.filtruTip));
  }
  tipLabel(tip: string) { return {SPITAL:'Spital',SPECIALIST:'Specialist',INVESTIGATIE:'Investigație'}[tip] || tip; }
  tipClass(tip: string) { return {SPITAL:'tip-spital',SPECIALIST:'tip-specialist',INVESTIGATIE:'tip-investigatie'}[tip] || ''; }
  urgLabel(u: string) { return {NORMAL:'Normal',URGENT:'Urgent',URGENTA_MAXIMA:'Urgență maximă'}[u] || u; }
  urgClass(u: string) { return {NORMAL:'urg-normal',URGENT:'urg-urgent',URGENTA_MAXIMA:'urg-max'}[u] || ''; }
}
