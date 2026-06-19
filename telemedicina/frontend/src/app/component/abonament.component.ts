import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-abonament',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
<div class="page-wrap">
  <nav class="navbar">
    <a routerLink="/pacient/dashboard" class="navbar-brand">
      <div class="brand-mark">+</div>TeleMedicina
    </a>
    <div class="navbar-nav">
      <a routerLink="/pacient/dashboard" routerLinkActive="active" class="nav-link"><span class="nav-icon">◈</span> Dashboard</a>
      <a routerLink="/pacient/consultatie" routerLinkActive="active" class="nav-link"><span class="nav-icon">♥</span> Consultație</a>
      <a routerLink="/pacient/programari" routerLinkActive="active" class="nav-link"><span class="nav-icon">◷</span> Programări</a>
      <a routerLink="/pacient/abonament" routerLinkActive="active" class="nav-link"><span class="nav-icon">◇</span> Abonament</a>
    </div>
    <div class="navbar-end">
      <button class="btn-nav-logout" (click)="auth.logout()">Ieșire</button>
    </div>
  </nav>

  <div class="page-content">
    <div class="page-header">
      <h1>Abonament</h1>
      <p>Gestionează planul tău de servicii medicale</p>
    </div>

    <div *ngIf="loadingProfil" class="loading-center">
      <div class="spinner"></div><span>Se încarcă...</span>
    </div>

    <!-- ===== ABONAMENT ACTIV ===== -->
    <ng-container *ngIf="!loadingProfil && areAbonament && !anulareSucurs">

      <div *ngIf="successMsg" class="alert alert-success">{{ successMsg }}</div>

      <div class="activ-card">
        <div class="activ-header">
          <div class="activ-badge">
            <span class="badge-dot"></span> Activ
          </div>
          <div class="activ-plan">{{ profil?.abonamentTip === 'LUNAR' ? 'Plan Lunar' : 'Plan Anual' }}</div>
        </div>
        <div class="activ-body">
          <div class="activ-info-grid">
            <div class="activ-info-item">
              <span class="ai-label">Preț</span>
              <span class="ai-val">{{ profil?.abonamentTip === 'LUNAR' ? '49,99 RON/lună' : '399,99 RON/an' }}</span>
            </div>
            <div class="activ-info-item" *ngIf="profil?.abonamentExpira">
              <span class="ai-label">Valabil până la</span>
              <span class="ai-val">{{ profil.abonamentExpira | date:'dd MMMM yyyy' }}</span>
            </div>
            <div class="activ-info-item">
              <span class="ai-label">Reînnoire</span>
              <span class="ai-val">Automată</span>
            </div>
          </div>

          <div class="activ-features">
            <h4>Ce include abonamentul tău</h4>
            <div class="features-grid">
              <div class="feat-item"><span class="feat-ic">🎥</span><div><strong>Consultații online</strong><p>Nelimitate cu medici specialiști</p></div></div>
              <div class="feat-item"><span class="feat-ic">🤖</span><div><strong>Diagnostic AI</strong><p>Analiză automată a simptomelor</p></div></div>
              <div class="feat-item"><span class="feat-ic">💊</span><div><strong>Rețete digitale</strong><p>Generate automat la nevoie</p></div></div>
              <div class="feat-item"><span class="feat-ic">📅</span><div><strong>Programări</strong><p>Automate cu medicul potrivit</p></div></div>
              <div class="feat-item" *ngIf="profil?.abonamentTip==='ANUAL'"><span class="feat-ic">⭐</span><div><strong>Prioritate</strong><p>La programări + Suport 24/7</p></div></div>
            </div>
          </div>

          <div class="activ-footer">
            <button class="btn btn-outline-danger" (click)="modalAnulare=true">Anulează abonamentul</button>
          </div>
        </div>
      </div>
    </ng-container>

    <!-- ===== ANULAT CU SUCCES ===== -->
    <div *ngIf="anulareSucurs" class="result-card card">
      <div class="result-icon">✓</div>
      <h2>Abonament anulat</h2>
      <p>Abonamentul tău a fost anulat. Vei continua să ai acces până la <strong>{{ profil?.abonamentExpira | date:'dd MMMM yyyy' }}</strong>.</p>
      <a routerLink="/pacient/dashboard" class="btn btn-primary">← Dashboard</a>
    </div>

    <!-- ===== FARA ABONAMENT — ALEGERE PLAN ===== -->
    <ng-container *ngIf="!loadingProfil && !areAbonament && !success">

      <div class="plans-grid">
        <div class="plan-card" [class.selected]="ales==='LUNAR'" (click)="ales='LUNAR'">
          <div class="plan-top">
            <h3>Lunar</h3>
            <div class="plan-price">
              <span class="p-val">49<span class="p-dec">,99</span></span>
              <span class="p-unit">RON / lună</span>
            </div>
          </div>
          <ul class="plan-feats">
            <li>✓ Consultații online nelimitate</li>
            <li>✓ Fișe medicale automate</li>
            <li>✓ Rețete pentru cazuri simple</li>
            <li>✓ Programări automate</li>
          </ul>
          <div class="plan-sel" [class.sel-active]="ales==='LUNAR'">
            {{ ales==='LUNAR' ? '✓ Selectat' : 'Selectează' }}
          </div>
        </div>

        <div class="plan-card plan-featured" [class.selected]="ales==='ANUAL'" (click)="ales='ANUAL'">
          <div class="plan-rec">Recomandat</div>
          <div class="plan-top">
            <h3>Anual</h3>
            <div class="plan-price">
              <span class="p-val">399<span class="p-dec">,99</span></span>
              <span class="p-unit">RON / an</span>
            </div>
            <div class="plan-save">Economisești ~200 RON</div>
          </div>
          <ul class="plan-feats">
            <li>✓ Tot ce include Lunar</li>
            <li>✓ Prioritate la programări</li>
            <li>✓ Acces la specialiști</li>
            <li>✓ Suport 24/7</li>
          </ul>
          <div class="plan-sel" [class.sel-active]="ales==='ANUAL'">
            {{ ales==='ANUAL' ? '✓ Selectat' : 'Selectează' }}
          </div>
        </div>
      </div>

      <div *ngIf="ales" class="checkout-bar">
        <div>
          <div class="checkout-lbl">Plan selectat</div>
          <strong class="checkout-plan">{{ ales==='LUNAR' ? 'Lunar — 49,99 RON/lună' : 'Anual — 399,99 RON/an' }}</strong>
        </div>
        <button class="btn btn-primary" (click)="modalConfirmare=true">
          Continuă →
        </button>
      </div>

      <div class="guarantee">🔒 Plata este procesată în siguranță. Poți anula oricând.</div>
    </ng-container>

    <!-- SUCCES CUMPARARE -->
    <div *ngIf="success" class="result-card card">
      <div class="result-icon result-icon-green">✓</div>
      <h2>Abonament activat!</h2>
      <p>Acum ai acces complet la toate serviciile TeleMedicina — consultații, programări și diagnostic AI.</p>
      <div class="result-btns">
        <a routerLink="/pacient/consultatie" class="btn btn-primary">Începe o consultație</a>
        <a routerLink="/pacient/dashboard" class="btn btn-ghost">← Dashboard</a>
      </div>
    </div>

    <div *ngIf="eroare" class="alert alert-error">{{ eroare }}</div>
  </div>
</div>

<!-- MODAL CONFIRMARE CUMPARARE -->
<div class="modal-overlay" *ngIf="modalConfirmare" (click)="modalConfirmare=false">
  <div class="modal" (click)="$event.stopPropagation()">
    <div class="modal-header">
      <h3>Confirmă abonamentul</h3>
      <button class="modal-close" (click)="modalConfirmare=false">✕</button>
    </div>
    <div class="modal-body">
      <div class="confirm-plan-box">
        <span class="cpb-name">{{ ales==='LUNAR' ? 'Plan Lunar' : 'Plan Anual' }}</span>
        <span class="cpb-price">{{ ales==='LUNAR' ? '49,99 RON/lună' : '399,99 RON/an' }}</span>
      </div>
      <div class="confirm-feats">
        <div class="cf-row"><span>✓</span> Consultații online nelimitate</div>
        <div class="cf-row"><span>✓</span> Fișe medicale și rețete automate</div>
        <div class="cf-row"><span>✓</span> Programări automate cu medici</div>
        <div class="cf-row" *ngIf="ales==='ANUAL'"><span>✓</span> Prioritate la programări + Suport 24/7</div>
      </div>
      <p class="confirm-note">Abonamentul se reînnoiește automat. Poți anula oricând din pagina Abonament.</p>
      <div *ngIf="eroare" class="form-error">{{ eroare }}</div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" (click)="modalConfirmare=false">Anulează</button>
      <button class="btn btn-primary" [disabled]="loading" (click)="cumpara()">
        <span *ngIf="!loading">✓ Confirm și activează</span>
        <span *ngIf="loading" style="display:flex;align-items:center;gap:.5rem"><span class="spinner"></span>Se procesează...</span>
      </button>
    </div>
  </div>
</div>

<!-- MODAL ANULARE ABONAMENT -->
<div class="modal-overlay" *ngIf="modalAnulare" (click)="modalAnulare=false">
  <div class="modal" (click)="$event.stopPropagation()">
    <div class="modal-header">
      <h3>Anulare abonament</h3>
      <button class="modal-close" (click)="modalAnulare=false">✕</button>
    </div>
    <div class="modal-body">
      <div class="anulare-warn">
        <div class="aw-icon">⚠</div>
        <p>Ești sigur că vrei să anulezi abonamentul <strong>{{ profil?.abonamentTip === 'LUNAR' ? 'Lunar' : 'Anual' }}</strong>?</p>
        <div class="aw-info" *ngIf="profil?.abonamentExpira">
          Vei continua să ai acces la toate serviciile până la <strong>{{ profil.abonamentExpira | date:'dd MMMM yyyy' }}</strong>, după care accesul va fi restricționat.
        </div>
      </div>
      <div *ngIf="eroare" class="form-error">{{ eroare }}</div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-ghost" (click)="modalAnulare=false">Păstrează abonamentul</button>
      <button class="btn btn-danger" [disabled]="loading" (click)="anuleaza()">
        <span *ngIf="!loading">Anulează abonamentul</span>
        <span *ngIf="loading" style="display:flex;align-items:center;gap:.5rem"><span class="spinner"></span>Se procesează...</span>
      </button>
    </div>
  </div>
</div>
  `,
  styles: [`
    :host { display:block; }

    /* ===== ABONAMENT ACTIV ===== */
    .activ-card {
      background:var(--white); border-radius:18px; border:1.5px solid var(--teal);
      overflow:hidden; box-shadow:var(--s2); max-width:860px;
    }
    .activ-header {
      background:var(--ink); padding:1.5rem 2rem;
      display:flex; align-items:center; gap:1rem;
    }
    .activ-badge {
      display:flex; align-items:center; gap:.45rem;
      background:rgba(14,183,164,.15); border:1px solid rgba(14,183,164,.3);
      color:var(--teal); font-size:.78rem; font-weight:700;
      padding:.3rem .85rem; border-radius:999px;
    }
    .badge-dot { width:6px; height:6px; border-radius:50%; background:var(--teal); }
    .activ-plan { color:var(--white); font-size:1.1rem; font-weight:800; margin-left:.25rem; }
    .activ-body { padding:1.75rem 2rem; }
    .activ-info-grid {
      display:flex; flex-wrap:wrap; gap:2rem 4rem;
      margin-bottom:1.75rem; padding-bottom:1.5rem; border-bottom:1px solid var(--fog);
    }
    .activ-info-item { display:flex; flex-direction:column; gap:.2rem; }
    .ai-label { font-size:.72rem; text-transform:uppercase; letter-spacing:.4px; color:var(--muted); }
    .ai-val { font-size:1rem; font-weight:700; color:var(--ink); }
    .activ-features { margin-bottom:1.75rem; }
    .activ-features h4 { font-size:.85rem; font-weight:700; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-bottom:1rem; }
    .features-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(200px,1fr)); gap:.75rem; }
    .feat-item { display:flex; align-items:flex-start; gap:.75rem; }
    .feat-ic { font-size:1.25rem; flex-shrink:0; margin-top:.1rem; }
    .feat-item strong { display:block; font-size:.875rem; color:var(--ink); margin-bottom:.1rem; }
    .feat-item p { font-size:.78rem; color:var(--muted); margin:0; }
    .activ-footer { padding-top:1.25rem; border-top:1px solid var(--fog); }
    .btn-outline-danger {
      background:transparent; border:1.5px solid #fca5a5; color:#dc2626;
      border-radius:10px; padding:.55rem 1.1rem; font-size:.85rem; font-weight:600; cursor:pointer;
      transition:all .18s;
    }
    .btn-outline-danger:hover { background:#fee2e2; }

    /* ===== PLANS ===== */
    .plans-grid { display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; max-width:780px; margin-bottom:1.5rem; }
    .plan-card {
      background:var(--white); border:2px solid var(--fog); border-radius:18px;
      padding:2rem; cursor:pointer; transition:all .2s; position:relative;
    }
    .plan-card:hover { border-color:var(--subtle); box-shadow:var(--s2); }
    .plan-card.selected { border-color:var(--teal); box-shadow:0 0 0 4px var(--teal-glow); }
    .plan-featured { background:linear-gradient(160deg, var(--teal-pale) 0%, var(--white) 100%); }
    .plan-rec {
      position:absolute; top:-13px; left:50%; transform:translateX(-50%);
      background:var(--teal); color:var(--ink); font-size:.72rem; font-weight:800;
      padding:.25rem 1.1rem; border-radius:999px; white-space:nowrap;
    }
    .plan-top { margin-bottom:1.25rem; }
    .plan-top h3 { font-size:1.1rem; font-weight:800; margin-bottom:.75rem; }
    .plan-price { display:flex; align-items:baseline; gap:.35rem; margin-bottom:.35rem; }
    .p-val { font-size:2.5rem; font-weight:900; letter-spacing:-1px; color:var(--ink); }
    .p-dec { font-size:1.4rem; }
    .p-unit { font-size:.8rem; color:var(--muted); }
    .plan-save { font-size:.78rem; font-weight:600; color:var(--teal-dark); }
    .plan-feats { list-style:none; display:flex; flex-direction:column; gap:.5rem; margin-bottom:1.5rem; font-size:.875rem; color:var(--ink-soft); }
    .plan-sel {
      display:flex; align-items:center; justify-content:center;
      padding:.55rem; border-radius:10px; font-size:.875rem; font-weight:600;
      border:1.5px solid var(--fog); color:var(--muted); transition:all .18s;
    }
    .plan-sel.sel-active { background:var(--teal); border-color:var(--teal); color:var(--ink); }

    .checkout-bar {
      display:flex; justify-content:space-between; align-items:center;
      gap:1.5rem; flex-wrap:wrap;
      background:var(--white); border:1px solid var(--fog); border-radius:14px;
      padding:1.25rem 1.75rem; max-width:780px; margin-bottom:1rem; box-shadow:var(--s1);
    }
    .checkout-lbl { font-size:.72rem; color:var(--muted); text-transform:uppercase; letter-spacing:.4px; margin-bottom:.2rem; }
    .checkout-plan { font-size:1rem; color:var(--ink); }
    .guarantee { font-size:.8rem; color:var(--muted); max-width:780px; }

    /* RESULT */
    .result-card { text-align:center; padding:3rem 2.5rem; max-width:480px; }
    .result-icon { width:64px; height:64px; border-radius:50%; background:#fee2e2; color:#dc2626; font-size:1.75rem; font-weight:700; display:flex; align-items:center; justify-content:center; margin:0 auto 1rem; }
    .result-icon-green { background:var(--teal-pale); color:var(--teal); }
    .result-card h2 { font-size:1.4rem; font-weight:800; margin-bottom:.5rem; }
    .result-card p { color:var(--muted); font-size:.9rem; line-height:1.65; margin-bottom:1.5rem; }
    .result-btns { display:flex; flex-direction:column; gap:.5rem; }
    .result-btns .btn { width:100%; }

    /* MODALS */
    .modal-overlay { position:fixed; inset:0; background:rgba(10,22,40,.55); backdrop-filter:blur(4px); display:flex; align-items:center; justify-content:center; z-index:1000; padding:1rem; }
    .modal { background:var(--white); border-radius:20px; box-shadow:var(--s3); width:100%; max-width:480px; border:1px solid var(--fog); }
    .modal-header { display:flex; justify-content:space-between; align-items:center; padding:1.5rem 1.75rem; border-bottom:1px solid var(--fog); }
    .modal-header h3 { font-size:1.05rem; font-weight:800; }
    .modal-close { width:30px; height:30px; border-radius:8px; background:var(--surface); border:1px solid var(--fog); cursor:pointer; display:flex; align-items:center; justify-content:center; }
    .modal-body { padding:1.5rem 1.75rem; }
    .modal-footer { display:flex; justify-content:flex-end; gap:.75rem; padding:1.25rem 1.75rem; border-top:1px solid var(--fog); flex-wrap:wrap; }

    .confirm-plan-box { display:flex; justify-content:space-between; align-items:center; background:var(--surface); border-radius:10px; padding:1rem 1.25rem; margin-bottom:1rem; }
    .cpb-name { font-weight:700; font-size:.95rem; }
    .cpb-price { font-weight:800; color:var(--teal-dark); }
    .confirm-feats { display:flex; flex-direction:column; gap:.45rem; margin-bottom:1rem; }
    .cf-row { display:flex; align-items:center; gap:.6rem; font-size:.875rem; color:var(--ink-soft); }
    .cf-row span { color:var(--teal); font-weight:700; }
    .confirm-note { font-size:.78rem; color:var(--muted); border-top:1px solid var(--fog); padding-top:.85rem; line-height:1.55; }

    .anulare-warn { text-align:center; padding:.5rem 0; }
    .aw-icon { font-size:2.5rem; margin-bottom:.85rem; }
    .anulare-warn p { font-size:.93rem; color:var(--ink-soft); margin-bottom:.75rem; }
    .aw-info { background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:.85rem 1rem; font-size:.84rem; color:#78350f; line-height:1.55; }
    .btn-danger { background:#dc2626; color:#fff; border-radius:10px; } .btn-danger:hover { background:#b91c1c; }

    @media(max-width:640px) { .plans-grid{ grid-template-columns:1fr; } .activ-header{ flex-direction:column; align-items:flex-start; } }
  `]
})
export class AbonamentComponent implements OnInit {
  ales = '';
  loading = false;
  loadingProfil = true;
  areAbonament = false;
  profil: any = null;
  success = false;
  anulareSucurs = false;
  justBought = false;
  eroare = '';
  successMsg = '';
  modalConfirmare = false;
  modalAnulare = false;

  private base = environment.apiUrl;

  constructor(private api: ApiService, public auth: AuthService, private http: HttpClient) {}

  ngOnInit(): void {
    this.api.profil$.subscribe((p: any) => {
      if (p && !this.justBought) {
        this.profil = p;
        this.areAbonament = p?.abonamentStare === 'ACTIV';
        this.loadingProfil = false;
      }
    });

    const cached = this.api.profilSnapshot;
    if (cached) {
      this.profil = cached;
      this.areAbonament = cached?.abonamentStare === 'ACTIV';
      this.loadingProfil = false;
    } else {
      this.api.getProfil().subscribe({
        next: (p: any) => {
          this.profil = p;
          this.areAbonament = p?.abonamentStare === 'ACTIV';
          this.loadingProfil = false;
        },
        error: () => { this.loadingProfil = false; }
      });
    }
  }

  cumpara(): void {
    this.loading = true; this.eroare = '';
    this.api.cumparaAbonament(this.ales).subscribe({
      next: () => {
        this.justBought = true;
        this.areAbonament = true;
        this.profil = { ...(this.profil || {}), abonamentStare: 'ACTIV', abonamentTip: this.ales };
        this.loading = false;
        this.modalConfirmare = false;
        this.success = true;
        setTimeout(() => {
          this.api.getAbonamentStatus().subscribe({
            next: (s: any) => {
              this.profil = { ...(this.profil || {}), ...s };
              this.areAbonament = s?.abonamentStare === 'ACTIV';
              this.justBought = false;
            },
            error: () => { this.justBought = false; }
          });
        }, 500);
      },
      error: () => { this.loading = false; this.eroare = 'Eroare la procesarea plății. Încearcă din nou.'; }
    });
  }

  anuleaza(): void {
    this.loading = true; this.eroare = '';
    this.http.delete(`${this.base}/pacient/abonament`).subscribe({
      next: () => {
        this.loading = false; this.modalAnulare = false;
        this.areAbonament = false; this.anulareSucurs = true;
        this.api.getProfil().subscribe({ next: (p: any) => { this.profil = p; } });
      },
      error: () => { this.loading = false; this.eroare = 'Eroare la anulare. Încearcă din nou.'; }
    });
  }
}
