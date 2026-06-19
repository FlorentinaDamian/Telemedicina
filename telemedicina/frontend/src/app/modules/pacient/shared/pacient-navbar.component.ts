// Salvati in: src/app/modules/pacient/shared/pacient-navbar.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-pacient-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
<nav class="navbar">
  <a routerLink="/pacient/dashboard" class="navbar-brand">
    <div class="brand-mark">+</div>TeleMedicina
  </a>
  <div class="navbar-nav">
    <a routerLink="/pacient/dashboard"   routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" class="nav-link">
      <span class="nav-icon">◈</span> Dashboard
    </a>
    <a routerLink="/pacient/consultatie" routerLinkActive="active" class="nav-link">
      <span class="nav-icon">♥</span> Consultație
    </a>
    <a routerLink="/pacient/programari"  routerLinkActive="active" class="nav-link">
      <span class="nav-icon">◷</span> Programări
    </a>
    <a routerLink="/pacient/retete"      routerLinkActive="active" class="nav-link">
      <span class="nav-icon">◉</span> Rețete
    </a>
    <a routerLink="/pacient/trimiteri"   routerLinkActive="active" class="nav-link">
      <span class="nav-icon">↗</span> Trimiteri
    </a>
    <a routerLink="/pacient/abonament"   routerLinkActive="active" class="nav-link">
      <span class="nav-icon">◇</span> Abonament
    </a>
    <a routerLink="/pacient/plati"       routerLinkActive="active" class="nav-link">
      <span class="nav-icon">💳</span> Plăți
    </a>
  </div>
  <div class="navbar-end">
    <div class="nav-avatar">{{ initiale() }}</div>
    <div class="nav-meta">
      <span class="nav-name">{{ (api.profilSnapshot?.prenume || '') + ' ' + (api.profilSnapshot?.nume || '') }}</span>
      <span class="nav-role">Pacient</span>
    </div>
    <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
  </div>
</nav>
  `
})
export class PacientNavbarComponent {
  constructor(public api: ApiService, public auth: AuthService) {}

  initiale(): string {
    const p = this.api.profilSnapshot;
    if (!p) return 'P';
    return ((p.prenume?.[0] || '') + (p.nume?.[0] || '')).toUpperCase();
  }
}