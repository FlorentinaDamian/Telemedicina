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
<div class="auth-container">
  <div class="auth-box">
    <div class="auth-header">
      <div class="logo-circle">⚕️</div>
      <h1>TeleMedicina</h1>
      <p>Consultații medicale online</p>
    </div>

    <form [formGroup]="loginForm" (ngSubmit)="login()" class="auth-form">
      <div *ngIf="errorMsg" class="alert alert-error">{{ errorMsg }}</div>

      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          type="email"
          formControlName="email"
          placeholder="exemple@mail.com"
        >
      </div>

      <div class="form-group">
        <label for="parola">Parolă</label>
        <input
          id="parola"
          type="password"
          formControlName="parola"
          placeholder="••••••••"
        >
      </div>

      <button type="submit" [disabled]="loginForm.invalid || isLoading">
        {{ isLoading ? 'Conectare...' : 'Conectare' }}
      </button>
    </form>

    <div class="auth-footer">
      <p>Nu ai cont? <a routerLink="/auth/register">Înregistrează-te</a></p>
    </div>
  </div>
</div>
  `,
  styles: [`
    .auth-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, var(--primary) 0%, #1a3a52 100%);
    }

    .auth-box {
      background: white;
      border-radius: 16px;
      padding: 3rem;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);
    }

    .auth-header {
      text-align: center;
      margin-bottom: 2rem;
    }

    .logo-circle {
      font-size: 3rem;
      margin-bottom: 1rem;
      display: block;
    }

    .auth-header h1 {
      background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 0.5rem;
    }

    .auth-header p { color: var(--text-secondary); }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
      margin-bottom: 2rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .form-group label {
      font-weight: 600;
      font-size: 0.9rem;
    }

    .form-group input {
      padding: 0.8rem;
      border: 2px solid var(--border-light);
      border-radius: 8px;
    }

    .form-group input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(6, 182, 212, 0.1);
    }

    button {
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
      color: white;
      padding: 0.9rem;
      border-radius: 8px;
      font-weight: 600;
      border: none;
      cursor: pointer;
    }

    button:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 25px rgba(6, 182, 212, 0.3);
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .alert {
      padding: 1rem;
      border-radius: 8px;
      border-left: 4px solid;
    }

    .alert-error {
      background: #fef2f2;
      border-color: var(--danger);
      color: #991b1b;
    }

    .auth-footer {
      text-align: center;
      padding-top: 1rem;
      border-top: 1px solid var(--border-light);
    }

    .auth-footer a {
      color: var(--accent);
      font-weight: 600;
    }

    @media (max-width: 480px) {
      .auth-box { padding: 2rem; margin: 1rem; }
    }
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
      this.router.navigate(['/pacient/dashboard']);
    }
  }

  login(): void {
    if (this.loginForm.invalid) return;
    
    this.isLoading = true;
    this.errorMsg = '';
    this.loginForm.get('email')?.disable();
    this.loginForm.get('parola')?.disable();  
    this.auth.login(this.loginForm.value).subscribe({
      next: (response: any) => {
        localStorage.setItem('token', response.token);
        localStorage.setItem('role', response.tip || 'PACIENT');
        this.router.navigate(['/pacient/dashboard']);
      },
      error: (err: any) => {
        this.isLoading = false;
        this.errorMsg = err.error?.message || 'Autentificare eșuată. Verifică datele introduse.';
        
        this.loginForm.get('email')?.enable();
        this.loginForm.get('parola')?.enable();  
      }
    });
  }
}
