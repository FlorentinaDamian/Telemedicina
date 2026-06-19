import { Routes } from '@angular/router';

export const PACIENT_ROUTES: Routes = [
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent)
  },
  {
    path: 'consultatie',
    loadComponent: () => import('./consultatie/consultatie.component').then(m => m.ConsultatieComponent)
  },
  {
    path: 'programari',
    loadComponent: () => import('./programari/programari.component').then(m => m.ProgramariComponent)
  },
  {
    path: 'abonament',
    loadComponent: () => import('./abonament/abonament.component').then(m => m.AbonamentComponent)
  },
  {
    path: 'retete',
    loadComponent: () => import('./retete/retete.component').then(m => m.ReteteComponent)
  },
  {
    path: 'trimiteri',
    loadComponent: () => import('./trimiteri/trimiteri.component').then(m => m.TrimiteriComponent)
  },
  {
    path: 'plati',
    loadComponent: () => import('./plati/plati.component').then(m => m.PlatiComponent)
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
];
