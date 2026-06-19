import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
<div class="auth-page">
  <div class="auth-card">
    <div class="auth-logo">
      <div class="logo-mark">+</div>
      <span class="logo-text">TeleMedicina</span>
    </div>

    <h1 class="auth-title">Cont nou</h1>
    <p class="auth-sub">Completează datele de mai jos</p>

    <div *ngIf="!success">
      <form [formGroup]="form" (ngSubmit)="submit()">

        <!-- Tip cont -->
        <div class="form-group">
          <label class="form-label">Tip cont</label>
          <select formControlName="tip" (change)="onTip()">
            <option value="PACIENT">Pacient (adult)</option>
            <option value="TUTORE">Tutore / Părinte</option>
          </select>
        </div>

        <!-- Email + Parolă -->
        <div class="form-grid2">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" formControlName="email" placeholder="email@exemplu.ro">
          </div>
          <div class="form-group">
            <label class="form-label">Parolă</label>
            <input type="password" formControlName="parola" placeholder="Minim 8 caractere">
          </div>
        </div>

        <!-- Nume + Prenume -->
        <div class="form-grid2">
          <div class="form-group">
            <label class="form-label">Nume</label>
            <input formControlName="nume">
          </div>
          <div class="form-group">
            <label class="form-label">Prenume</label>
            <input formControlName="prenume">
          </div>
        </div>

        <!-- Date pacient adult -->
        <ng-container *ngIf="!esteTutore">
          <div class="form-grid2">
            <div class="form-group">
              <label class="form-label">Data nașterii</label>
              <input type="date" formControlName="dataNastere">
            </div>
            <div class="form-group">
              <label class="form-label">Telefon</label>
              <input formControlName="telefon" placeholder="07xx xxx xxx">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">CNP</label>
            <input formControlName="cnp" placeholder="1234567890123" maxlength="13">
          </div>
          <div class="form-group">
            <label class="form-label">Adresă</label>
            <input formControlName="adresa" placeholder="Stradă, număr, oraș">
          </div>
        </ng-container>

        <!-- Date tutore + copil -->
        <ng-container *ngIf="esteTutore">
          <div class="form-grid2">
            <div class="form-group">
              <label class="form-label">Telefon</label>
              <input formControlName="telefon" placeholder="07xx xxx xxx">
            </div>
            <div class="form-group">
              <label class="form-label">CNP tutore</label>
              <input formControlName="cnp" placeholder="1234567890123" maxlength="13">
            </div>
          </div>
          <div class="section-sep"><span>Date copil</span></div>
          <div class="form-grid2">
            <div class="form-group">
              <label class="form-label">Nume copil</label>
              <input formControlName="copiNume">
            </div>
            <div class="form-group">
              <label class="form-label">Prenume copil</label>
              <input formControlName="copiPrenume">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Data nașterii copil</label>
            <input type="date" formControlName="copiDataNastere">
          </div>
        </ng-container>

        <p class="form-error" *ngIf="eroare">{{ eroare }}</p>

        <button type="submit" class="btn btn-primary btn-full" [disabled]="form.invalid || loading">
          {{ loading ? 'Se procesează...' : 'Creează cont' }}
        </button>
      </form>
    </div>

    <div class="success-box" *ngIf="success">
      <div class="success-icon">✓</div>
      <h3>Cont creat cu succes!</h3>
      <p>Te poți autentifica acum cu datele introduse.</p>
      <a routerLink="/auth/login" class="btn btn-primary">Mergi la autentificare</a>
    </div>

    <p class="auth-footer">Ai deja cont? <a routerLink="/auth/login">Autentifică-te</a></p>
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
      padding:2.5rem;
      width:100%;
      max-width:520px;
    }
    .auth-logo {
      display:flex; align-items:center; gap:.6rem; margin-bottom:1.75rem;
    }
    .logo-mark {
      width:32px; height:32px; background:var(--teal); border-radius:8px;
      display:flex; align-items:center; justify-content:center;
      font-size:1.1rem; font-weight:900; color:var(--ink);
    }
    .logo-text { font-size:1.05rem; font-weight:800; color:var(--ink); }
    .auth-title { font-size:1.5rem; font-weight:800; letter-spacing:-.3px; margin-bottom:.25rem; }
    .auth-sub { color:var(--muted); font-size:.875rem; margin-bottom:1.5rem; }
    .section-sep {
      display:flex; align-items:center; gap:.75rem;
      color:var(--muted); font-size:.76rem; font-weight:600;
      text-transform:uppercase; letter-spacing:.5px;
      margin:.25rem 0 1rem;
    }
    .section-sep::before, .section-sep::after {
      content:''; flex:1; height:1px; background:var(--fog);
    }
    .btn-full { width:100%; padding:.78rem; font-size:.925rem; margin-top:.25rem; }
    .success-box { text-align:center; padding:1.5rem 0; }
    .success-icon {
      width:56px; height:56px; border-radius:50%;
      background:#ecfdf5; color:#10b981;
      font-size:1.5rem; font-weight:700;
      display:flex; align-items:center; justify-content:center;
      margin:0 auto 1rem;
    }
    .success-box h3 { font-size:1.1rem; font-weight:700; margin-bottom:.4rem; }
    .success-box p { color:var(--muted); font-size:.875rem; margin-bottom:1.25rem; }
    .auth-footer { text-align:center; margin-top:1.25rem; font-size:.85rem; color:var(--muted); }
    .auth-footer a { color:var(--teal); font-weight:600; }
  `]
})
export class RegisterComponent {
  form: FormGroup;
  eroare = '';
  success = false;
  loading = false;
  esteTutore = false;

  constructor(private fb: FormBuilder, private auth: AuthService) {
    this.form = this.fb.group({
      tip: ['PACIENT'],
      email: ['', [Validators.required, Validators.email]],
      parola: ['', [Validators.required, Validators.minLength(8)]],
      nume: ['', Validators.required],
      prenume: ['', Validators.required],
      dataNastere: [''],
      telefon: [''],
      cnp: [''],
      adresa: [''],
      copiNume: [''],
      copiPrenume: [''],
      copiDataNastere: ['']
    });
  }

  onTip(): void { this.esteTutore = this.form.get('tip')?.value === 'TUTORE'; }

  submit(): void {
    this.loading = true; this.eroare = '';
    this.auth.register(this.form.value).subscribe({
      next: () => { this.loading = false; this.success = true; },
      error: (e: any) => { this.loading = false; this.eroare = e.error?.mesaj || 'Eroare la înregistrare.'; }
    });
  }
}
