import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
<div class="auth-page">
  <div class="auth-card">
    <div class="auth-logo">
      <div class="logo-mark">+</div>
      <span class="logo-text">TeleMedicina</span>
    </div>

    <h1 class="auth-title">Bun venit</h1>
    <p class="auth-sub">Autentifică-te pentru a continua</p>

    <div *ngIf="errorMsg" class="form-error">{{ errorMsg }}</div>

    <form [formGroup]="loginForm" (ngSubmit)="login()">
      <div class="form-group">
        <label class="form-label">Adresă email</label>
        <input type="email" formControlName="email" placeholder="nume@exemplu.ro">
      </div>
      <div class="form-group">
        <label class="form-label">Parolă</label>
        <input type="password" formControlName="parola" placeholder="••••••••">
      </div>

      <button type="submit" class="btn btn-primary btn-full" [disabled]="loginForm.invalid || isLoading">
        <span *ngIf="!isLoading">Conectare</span>
        <span *ngIf="isLoading" class="btn-loading"><span class="spinner"></span> Se conectează...</span>
      </button>
    </form>

    <p class="auth-footer">Nu ai cont? <a routerLink="/auth/register">Înregistrează-te gratuit</a></p>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }
    .auth-page {
      min-height:100vh;
      background:var(--surface);
      display:flex;
      align-items:center;
      justify-content:center;
      padding:2rem;
    }
    .auth-card {
      background:var(--white);
      border-radius:20px;
      border:1px solid var(--fog);
      box-shadow:var(--s2);
      padding:2.75rem;
      width:100%;
      max-width:420px;
    }
    .auth-logo {
      display:flex;
      align-items:center;
      gap:.6rem;
      margin-bottom:2rem;
    }
    .logo-mark {
      width:32px; height:32px;
      background:var(--teal);
      border-radius:8px;
      display:flex; align-items:center; justify-content:center;
      font-size:1.1rem; font-weight:900; color:var(--ink);
    }
    .logo-text { font-size:1.05rem; font-weight:800; color:var(--ink); }
    .auth-title { font-size:1.5rem; font-weight:800; letter-spacing:-.3px; margin-bottom:.3rem; }
    .auth-sub { color:var(--muted); font-size:.875rem; margin-bottom:1.75rem; }
    .btn-full { width:100%; padding:.78rem; font-size:.925rem; margin-top:.25rem; }
    .btn-loading { display:flex; align-items:center; gap:.5rem; justify-content:center; }
    .auth-footer { text-align:center; margin-top:1.5rem; font-size:.85rem; color:var(--muted); }
    .auth-footer a { color:var(--teal); font-weight:600; }
  `]
})
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  errorMsg = '';

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {
    this.loginForm = this.fb.group({
      email: new FormControl('', [Validators.required, Validators.email]),
      parola: new FormControl('', [Validators.required, Validators.minLength(6)])
    });
  }

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.navigateByRole(this.auth.getUser()?.tip || 'PACIENT');
    }
  }

  login(): void {
    if (this.loginForm.invalid) return;
    this.isLoading = true;
    this.errorMsg = '';
    this.loginForm.get('email')?.disable();
    this.loginForm.get('parola')?.disable();

    this.auth.login(this.loginForm.getRawValue()).subscribe({
      next: (response: any) => { this.navigateByRole(response.tip || 'PACIENT'); },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMsg = err.message || 'Autentificare eșuată. Verifică datele introduse.';
        this.loginForm.get('email')?.enable();
        this.loginForm.get('parola')?.enable();
      }
    });
  }

  private navigateByRole(tip: string): void {
    switch (tip.toUpperCase()) {
      case 'DOCTOR': this.router.navigate(['/doctor/agenda']); break;
      case 'ADMIN':  this.router.navigate(['/admin/dashboard']); break;
      default:       this.router.navigate(['/pacient/dashboard']); break;
    }
  }
}
