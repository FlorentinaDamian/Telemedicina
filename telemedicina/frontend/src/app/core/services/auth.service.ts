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
