
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, RegisterRequest } from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private tokenKey = 'tm_token';
  private userKey  = 'tm_user';
  private _user$ = new BehaviorSubject<LoginResponse | null>(this.getStoredUser());

  constructor(private http: HttpClient, private router: Router) {}

  login(req: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, req).pipe(
      tap(res => {
        localStorage.setItem(this.tokenKey, res.token);
        localStorage.setItem(this.userKey, JSON.stringify(res));
        this._user$.next(res);
      })
    );
  }

  register(req: RegisterRequest): Observable<any> {
    return this.http.post(`${environment.apiUrl}/auth/register`, req);
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this._user$.next(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null { return localStorage.getItem(this.tokenKey); }
  isLoggedIn(): boolean { return !!this.getToken(); }
  getUser(): LoginResponse | null { return this._user$.value; }
  get user$(): Observable<LoginResponse | null> { return this._user$.asObservable(); }

  private getStoredUser(): LoginResponse | null {
    const s = localStorage.getItem(this.userKey);
    return s ? JSON.parse(s) : null;
  }
}

import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PacientProfil, AfectiuneCronica, FisaGenerataResponse,
  EvaluareResponse, AgendaItem, IstoricItem
} from '../models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = environment.apiUrl;
  constructor(private http: HttpClient) {}

  getProfil(): Observable<PacientProfil> { return this.http.get<PacientProfil>(`${this.base}/pacient/profil`); }
  getIstoric(): Observable<IstoricItem[]> { return this.http.get<IstoricItem[]>(`${this.base}/pacient/istoric`); }
  getAfectiuni(): Observable<AfectiuneCronica[]> { return this.http.get<AfectiuneCronica[]>(`${this.base}/pacient/afectiuni`); }
  adaugaAfectiune(body: any): Observable<any> { return this.http.post(`${this.base}/pacient/afectiune`, body); }
  cumpараAbonament(tip: string): Observable<any> { return this.http.post(`${this.base}/pacient/abonament`, { tip }); }
  getProgramari(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/consultatie/programari`); }

  startConsultatie(body: any): Observable<FisaGenerataResponse> {
    return this.http.post<FisaGenerataResponse>(`${this.base}/consultatie/start`, body);
  }
  completeazaFisa(fisaId: string, raspunsuriJson: string): Observable<EvaluareResponse> {
    return this.http.post<EvaluareResponse>(`${this.base}/consultatie/completeaza`, { fisaId, raspunsuriJson });
  }

  getAgenda(): Observable<AgendaItem[]> { return this.http.get<AgendaItem[]>(`${this.base}/doctor/agenda`); }
  getDetaliiConsultatie(programareId: string): Observable<any> {
    return this.http.get(`${this.base}/doctor/consultatie/${programareId}`);
  }
  finalizeazaConsultatie(programareId: string, body: any): Observable<any> {
    return this.http.post(`${this.base}/doctor/consultatie/${programareId}/finalizeaza`, body);
  }

  getPacientiAdmin(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/admin/pacienti`); }
  getDoctori(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/admin/doctori`); }
  getAbonamenteExpirare(): Observable<any[]> { return this.http.get<any[]>(`${this.base}/admin/abonamente-expirare`); }
}

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) return true;
  inject(Router).navigate(['/auth/login']);
  return false;
};

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const allowedRoles: string[] = route.data?.['roles'] ?? [];
  const user = auth.getUser();
  if (user && allowedRoles.includes(user.tip)) return true;
  inject(Router).navigate(['/auth/login']);
  return false;
};

import { HttpInterceptorFn } from '@angular/common/http';
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).getToken();
  if (token) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
