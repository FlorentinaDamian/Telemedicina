import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject, tap } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private base = environment.apiUrl;

  private _profil$ = new BehaviorSubject<any>(null);
  get profil$(): Observable<any> { return this._profil$.asObservable(); }
  get profilSnapshot(): any { return this._profil$.value; }

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    let errorMsg = 'O eroare a apărut. Încercați din nou.';
    if (error.error instanceof ErrorEvent) {
      errorMsg = `Eroare: ${error.error.message}`;
    } else if (error.status === 400) {
      errorMsg = error.error?.mesaj || error.error?.message || 'Date invalide.';
    } else if (error.status === 401) {
      errorMsg = 'Sesiune expirată.';
      localStorage.clear();
    } else if (error.status === 403) {
      errorMsg = error.error?.mesaj || 'Nu aveți permisiune.';
    } else if (error.status === 404) {
      errorMsg = error.error?.mesaj || 'Resursa nu a fost găsită.';
    } else if (error.status >= 500) {
      errorMsg = error.error?.mesaj || 'Eroare server.';
    }
    console.error('API Error:', error);
    return throwError(() => ({ message: errorMsg, status: error.status }));
  }

  private mapProfil(r: any): any {
    return {
      id: r.ID || r.id || '',
      nume: r.NUME || r.nume || 'N/A',
      prenume: r.PRENUME || r.prenume || 'N/A',
      varsta: Number(r.VARSTA || r.varsta || 0),
      esteCopil: (r.ESTE_COPIL || r.esteCopil || 0) == 1,
      telefon: r.TELEFON || r.telefon || '',
      adresa: r.ADRESA || r.adresa || '',
      email: r.EMAIL || r.email || '',
      tutoreNume: r.TUTORE_NUME || r.tutoreNume || '',
      tutorePrenume: r.TUTORE_PRENUME || r.tutorePrenume || '',
      abonamentStare: r.ABONAMENT_STARE || r.abonamentStare || 'INACTIV',
      abonamentTip: r.ABONAMENT_TIP || r.abonamentTip || '',
      abonamentExpira: r.ABONAMENT_EXPIRA || r.abonamentExpira || null
    };
  }

  getProfil(): Observable<any> {
    return this.http.get<any>(`${this.base}/pacient/profil`).pipe(
      map(r => this.mapProfil(r)),
      tap(profil => this._profil$.next(profil)),
      catchError(err => this.handleError(err))
    );
  }

  invalidateProfil(): void { this._profil$.next(null); }

  updateProfilLocal(patch: Partial<any>): void {
    const current = this._profil$.value;
    if (current) this._profil$.next({ ...current, ...patch });
  }
  cumparaAbonament(tip: string): Observable<any> {
    return this.http.post(`${this.base}/pacient/abonament`, { tip }).pipe(
      tap(() => this.invalidateProfil()),
      catchError(err => this.handleError(err))
    );
  }

  getAbonamentStatus(): Observable<any> {
    return this.http.get<any>(`${this.base}/pacient/abonament/status`).pipe(
      tap((status: any) => this.updateProfilLocal({
        abonamentStare: status.abonamentStare,
        abonamentTip: status.abonamentTip,
        abonamentExpira: status.abonamentExpira
      })),
      catchError(err => this.handleError(err))
    );
  }

  anuleazaAbonament(): Observable<any> {
    return this.http.delete(`${this.base}/pacient/abonament`).pipe(
      tap(() => this.invalidateProfil()),
      catchError(err => this.handleError(err))
    );
  }
  getIstoric(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/pacient/istoric`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getAfectiuni(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/pacient/afectiuni`).pipe(
      map(list => (list || []).map(r => ({
        id: r.ID || r.id || '',
        denumire: r.DENUMIRE || r.denumire || 'N/A',
        categorie: r.CATEGORIE || r.categorie || 'ALT',
        observatii: r.OBSERVATII || r.observatii || ''
      }))),
      catchError(err => this.handleError(err))
    );
  }

  adaugaAfectiune(body: any): Observable<any> {
    return this.http.post(`${this.base}/pacient/afectiune`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }

  updateAfectiune(id: string, body: any): Observable<any> {
    return this.http.put(`${this.base}/pacient/afectiune/${id}`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }

  deleteAfectiune(id: string): Observable<any> {
    return this.http.delete(`${this.base}/pacient/afectiune/${id}`).pipe(
      catchError(err => this.handleError(err))
    );
  }
  getProgramari(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/consultatie/programari`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  confirmaProgramare(id: string): Observable<any> {
    return this.http.patch(`${this.base}/pacient/programari/${id}/confirma`, {}).pipe(
      catchError(err => this.handleError(err))
    );
  }

  anuleazaProgramarePacient(id: string): Observable<any> {
    return this.http.patch(`${this.base}/pacient/programari/${id}/anuleaza`, {}).pipe(
      catchError(err => this.handleError(err))
    );
  }
  startConsultatie(body: any): Observable<any> {
    return this.http.post<any>(`${this.base}/consultatie/start`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }

  completeazaFisa(fisaId: string, raspunsuriJson: string): Observable<any> {
    return this.http.post<any>(`${this.base}/consultatie/completeaza`, { fisaId, raspunsuriJson }).pipe(
      catchError(err => this.handleError(err))
    );
  }
  getRetetePacient(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/reteta/pacient`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getRetetaById(retetaId: string): Observable<any> {
    return this.http.get<any>(`${this.base}/reteta/pacient/${retetaId}`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getReteteleDoctor(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/reteta/doctor`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getReteteleAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/reteta/admin`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getTrimiteriPacient(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/trimitere/pacient`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getTrimiteriDoctor(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/trimitere/doctor`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getTrimiteriAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/trimitere/admin`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getPlatiPacient(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/plata/pacient`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getPlatiAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/plata/admin`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getStatisticiPlati(): Observable<any> {
    return this.http.get<any>(`${this.base}/plata/admin/statistici`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getProgramDoctor(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/doctor/program`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  adaugaTuraProgram(body: any): Observable<any> {
    return this.http.post(`${this.base}/doctor/program`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }

  updateTuraProgram(id: string, body: any): Observable<any> {
    return this.http.put(`${this.base}/doctor/program/${id}`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }

  deleteTuraProgram(id: string): Observable<any> {
    return this.http.delete(`${this.base}/doctor/program/${id}`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getProgramDoctorAdmin(doctorId: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/doctor/program/admin/${doctorId}`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }
  getConsultatiiDoctor(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/consultatie-online/doctor`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getDetaliiConsultatieDoctor(consultatieId: string): Observable<any> {
    return this.http.get<any>(`${this.base}/consultatie-online/doctor/${consultatieId}`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getConsultatiiPacient(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/consultatie-online/pacient`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getFisaMedicala(requestId: string): Observable<any> {
    return this.http.get<any>(`${this.base}/consultatie-online/fisa/${requestId}`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getConsultatiiAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/consultatie-online/admin`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }
  getStatisticiAdmin(): Observable<any> {
    return this.http.get<any>(`${this.base}/admin/statistici`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  getProgramariInterval(zile: number = 30): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/statistici/programari?zile=${zile}`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }
  getAgenda(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/doctor/agenda`).pipe(
      map((list: any[]) => (list || []).map((r: any) => ({
        programareId: r.PROGRAMARE_ID || r.programareId || '',
        dataOraStart: r.DATA_ORA_START || r.dataOraStart || '',
        durataMinute: Number(r.DURATA_MINUTE || r.durataMinute || 30),
        pacientNume: r.PACIENT_NUME || r.pacientNume || 'N/A',
        varsta: Number(r.VARSTA || r.varsta || 0),
        esteCopil: (r.ESTE_COPIL || r.esteCopil || 0) == 1,
        simptom1: r.SIMPTOM_1 || r.simptom1 || '',
        simptom2: r.SIMPTOM_2 || r.simptom2 || '',
        simptom3: r.SIMPTOM_3 || r.simptom3 || '',
        nivelComplexitate: Number(r.NIVEL_COMPLEXITATE || r.nivelComplexitate || 1),
        diagnosticProvizoriu1: r.DIAGNOSTIC_PROVIZORIU_1 || r.diagnosticProvizoriu1 || '',
        diagnosticProvizoriu2: r.DIAGNOSTIC_PROVIZORIU_2 || r.diagnosticProvizoriu2 || ''
      })).sort((a: any, b: any) => new Date(a.dataOraStart).getTime() - new Date(b.dataOraStart).getTime())),
      catchError(err => this.handleError(err))
    );
  }

  getDetaliiConsultatie(programareId: string): Observable<any> {
    return this.http.get(`${this.base}/doctor/consultatie/${programareId}`).pipe(
      catchError(err => this.handleError(err))
    );
  }

  finalizeazaConsultatie(programareId: string, body: any): Observable<any> {
    return this.http.post(`${this.base}/doctor/consultatie/${programareId}/finalizeaza`, body).pipe(
      catchError(err => this.handleError(err))
    );
  }
  getPacientiAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/pacienti`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getDoctori(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/doctori`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getProgramariAdmin(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/programari`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  getAbonamenteExpirare(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/admin/abonamente-expirare`).pipe(
      map(list => list || []),
      catchError(err => this.handleError(err))
    );
  }

  login(email: string, parola: string): Observable<any> {
    return this.http.post(`${this.base}/auth/login`, { email, parola }).pipe(
      catchError(err => this.handleError(err))
    );
  }
}