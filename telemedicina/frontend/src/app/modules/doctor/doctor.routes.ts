import { Routes } from '@angular/router';

export const DOCTOR_ROUTES: Routes = [
  {
    path: 'agenda',
    loadComponent: () => import('./agenda/agenda.component').then(m => m.AgendaComponent)
  },
  {
    path: 'consultatii',
    loadComponent: () => import('./consultatii/consultatii-doctor.component').then(m => m.ConsultatiiDoctorComponent)
  },
  {
    path: 'retete',
    loadComponent: () => import('./retete-doctor/retete-doctor.component').then(m => m.ReteteDoctoRComponent)
  },
  {
    path: 'trimiteri',
    loadComponent: () => import('./trimiteri-doctor/trimiteri-doctor.component').then(m => m.TrimiteriDoctorComponent)
  },
  {
    path: 'program',
    loadComponent: () => import('./program/program-doctor.component').then(m => m.ProgramDoctorComponent)
  },
  { path: '', redirectTo: 'agenda', pathMatch: 'full' }
];
