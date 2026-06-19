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
<div class="auth-shell">
  <div class="auth-left">
    <div class="al-inner">
      <div class="al-brand">
        <div class="al-mark">+</div>
        <span>TeleMedicina</span>
      </div>
      <h1 class="al-headline">Sănătatea ta,<br><em>în trei pași simpli</em></h1>
      <div class="steps-track">
        <div class="step-item" [class.done]="true" [class.cur]="!success">
          <div class="step-num">1</div>
          <div class="step-text">
            <strong>Creare cont</strong>
            <span>Date personale</span>
          </div>
        </div>
        <div class="step-connector" [class.done]="success"></div>
        <div class="step-item" [class.done]="success">
          <div class="step-num">2</div>
          <div class="step-text">
            <strong>Abonament</strong>
            <span>Alege planul</span>
          </div>
        </div>
        <div class="step-connector"></div>
        <div class="step-item">
          <div class="step-num">3</div>
          <div class="step-text">
            <strong>Prima consultație</strong>
            <span>Start!</span>
          </div>
        </div>
      </div>
    </div>
    <div class="al-deco"></div>
  </div>

  <div class="auth-right">
    <div class="ar-box" *ngIf="!success">
      <div class="ar-header">
        <h2>Cont nou</h2>
        <p>Completați datele de mai jos pentru a continua</p>
      </div>

      <div *ngIf="eroare" class="form-error">{{ eroare }}</div>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="form-group">
          <label class="form-label">Tip cont</label>
          <select formControlName="tip" (change)="onTip()">
            <option value="PACIENT">Pacient (adult)</option>
            <option value="TUTORE">Tutore / Părinte</option>
          </select>
        </div>

        <div class="form-grid2">
          <div class="form-group">
            <label class="form-label">Nume</label>
            <input formControlName="nume" placeholder="Popescu">
          </div>
          <div class="form-group">
            <label class="form-label">Prenume</label>
            <input formControlName="prenume" placeholder="Ion">
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Adresă email</label>
          <input type="email" formControlName="email" placeholder="email@exemplu.ro">
        </div>

        <div class="form-group">
          <label class="form-label">Parolă <span class="hint-inline">(minim 8 caractere)</span></label>
          <input type="password" formControlName="parola" placeholder="••••••••">
        </div>

        <div class="form-grid2" *ngIf="!esteTutore">
          <div class="form-group">
            <label class="form-label">Data nașterii</label>
            <input type="date" formControlName="dataNastere">
          </div>
          <div class="form-group">
            <label class="form-label">Telefon</label>
            <input formControlName="telefon" placeholder="07xx xxx xxx">
          </div>
        </div>

        <div *ngIf="esteTutore" class="child-section">
          <div class="section-divider">
            <span>Date copil</span>
          </div>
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
        </div>

        <button type="submit" class="btn btn-primary btn-full" [disabled]="form.invalid || loading">
          <span *ngIf="!loading">Creare cont</span>
          <span *ngIf="loading" class="btn-loading"><span class="spinner"></span> Se procesează...</span>
        </button>
      </form>

      <p class="ar-footer">Ai deja cont? <a routerLink="/auth/login">Autentifică-te</a></p>
    </div>

    <div class="ar-box success-box" *ngIf="success">
      <div class="success-icon">✓</div>
      <h2>Cont creat cu succes!</h2>
      <p>Contul tău a fost înregistrat. Te poți autentifica acum cu datele introduse.</p>
      <a routerLink="/auth/login" class="btn btn-primary btn-full" style="margin-top:1.5rem">Mergi la autentificare</a>
    </div>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }
    .auth-shell { display:grid; grid-template-columns:1fr 1fr; min-height:100vh; }

    .auth-left {
      background:var(--ink);
      display:flex; align-items:center; justify-content:center;
      padding:3rem; position:relative; overflow:hidden;
    }
    .al-deco {
      position:absolute; top:-100px; left:-80px;
      width:320px; height:320px; border-radius:50%;
      background:rgba(14,183,164,.06); border:1px solid rgba(14,183,164,.1);
    }
    .al-inner { position:relative; z-index:1; max-width:380px; width:100%; }
    .al-brand { display:flex; align-items:center; gap:.6rem; margin-bottom:2.5rem; }
    .al-mark { width:32px; height:32px; background:var(--teal); border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:1.1rem; font-weight:900; color:var(--ink); }
    .al-brand span { font-size:1.1rem; font-weight:800; color:var(--white); }
    .al-headline { font-size:2.1rem; font-weight:800; color:var(--white); line-height:1.2; letter-spacing:-.4px; margin-bottom:2.5rem; }
    .al-headline em { color:var(--teal); font-style:normal; }

    .steps-track { display:flex; flex-direction:column; gap:0; }
    .step-item { display:flex; align-items:flex-start; gap:.9rem; }
    .step-num {
      width:28px; height:28px; border-radius:50%; border:1.5px solid rgba(255,255,255,.2);
      display:flex; align-items:center; justify-content:center;
      font-size:.75rem; font-weight:700; color:rgba(255,255,255,.4);
      flex-shrink:0; margin-top:2px;
    }
    .step-item.done .step-num { border-color:var(--teal); background:rgba(14,183,164,.2); color:var(--teal); }
    .step-item.cur .step-num { border-color:var(--white); background:var(--white); color:var(--ink); }
    .step-text { display:flex; flex-direction:column; gap:1px; padding-bottom:1rem; }
    .step-text strong { font-size:.875rem; color:rgba(255,255,255,.4); font-weight:600; }
    .step-item.done .step-text strong, .step-item.cur .step-text strong { color:var(--white); }
    .step-text span { font-size:.75rem; color:rgba(255,255,255,.3); }
    .step-connector { width:1.5px; height:20px; background:rgba(255,255,255,.12); margin-left:13px; margin-bottom:.2rem; }
    .step-connector.done { background:var(--teal); }

    .auth-right { background:var(--surface); display:flex; align-items:center; justify-content:center; padding:2rem; }
    .ar-box { background:var(--white); border-radius:20px; padding:2.5rem; width:100%; max-width:460px; box-shadow:var(--s2); border:1px solid var(--fog); }
    .ar-header { margin-bottom:1.75rem; }
    .ar-header h2 { font-size:1.45rem; font-weight:800; letter-spacing:-.3px; margin-bottom:.3rem; }
    .ar-header p { color:var(--muted); font-size:.875rem; }
    .hint-inline { color:var(--muted); font-weight:400; }
    .section-divider { display:flex; align-items:center; gap:.75rem; color:var(--muted); font-size:.75rem; font-weight:600; text-transform:uppercase; letter-spacing:.5px; margin:.5rem 0 1rem; }
    .section-divider::before,.section-divider::after { content:''; flex:1; height:1px; background:var(--fog); }
    .child-section { background:var(--surface); border-radius:10px; padding:1rem; margin-bottom:1rem; }
    .btn-full { width:100%; padding:.75rem; font-size:.9rem; }
    .btn-loading { display:flex; align-items:center; gap:.5rem; justify-content:center; }
    .ar-footer { text-align:center; margin-top:1.25rem; font-size:.84rem; color:var(--muted); }
    .ar-footer a { color:var(--teal); font-weight:600; }

    .success-box { text-align:center; padding:3rem; }
    .success-icon { width:64px; height:64px; background:var(--teal-pale); border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:1.75rem; color:var(--teal); margin:0 auto 1.25rem; }
    .success-box h2 { margin-bottom:.5rem; }
    .success-box p { color:var(--muted); font-size:.9rem; }

    @media(max-width:768px){ .auth-shell{grid-template-columns:1fr;} .auth-left{display:none;} }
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