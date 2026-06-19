export interface LoginRequest {
  email: string;
  parola: string;
}

export interface LoginResponse {
  token: string;
  userId: string;
  tip: string;
  email: string;
}

export interface RegisterRequest {
  email: string;
  parola: string;
  tip: string;
  nume: string;
  prenume: string;
  dataNastere?: string;
  telefon?: string;
  adresa?: string;
  cnp?: string;
  copiNume?: string;
  copiPrenume?: string;
  copiDataNastere?: string;
  copiCnp?: string;
}

export interface PacientProfil {
  id: string;
  nume: string;
  prenume: string;
  varsta: number;
  esteCopil: boolean;
  telefon: string;
  adresa: string;
  email: string;
  tutoreNume?: string;
  tutorePrenume?: string;
  abonamentStare: string;
  abonamentTip: string;
  abonamentExpira: string;
}

export interface AfectiuneCronica {
  id: string;
  denumire: string;
  categorie: string;
  observatii: string;
}

export interface Intrebare {
  id: string;
  tip: 'TEXT_LIBER' | 'GRILA' | 'CHECKBOX';
  text: string;
  optiuni?: string[];
  obligatoriu: boolean;
}

export interface FisaGenerataResponse {
  requestId: string;
  fisaId: string;
  templateCod: string;
  urgenta: boolean;
  intrebari: Intrebare[];
}

export interface Medicament {
  denumire: string;
  doza: string;
  frecventa: string;
  durataZile: number;
  instructiuni: string;
}

export interface RetetaDTO {
  retetaId: string;
  diagnosticAsociat: string;
  autoGenerata: boolean;
  medicamente: Medicament[];
}

export interface ProgramareDTO {
  programareId: string;
  doctorNume: string;
  dataOraStart: string;
  durataMinute: number;
  stare: string;
}

export interface EvaluareResponse {
  diagnostic1: string;
  diagnostic2: string;
  nivelComplexitate: number;
  redirectionatUrgente: boolean;
  reteta?: RetetaDTO;
  programare?: ProgramareDTO;
}

export interface AgendaItem {
  programareId: string;
  dataOraStart: string;
  durataMinute: number;
  pacientNume: string;
  varsta: number;
  esteCopil: boolean;
  simptom1: string;
  simptom2?: string;
  simptom3?: string;
  nivelComplexitate: number;
  diagnosticProvizoriu1?: string;
  diagnosticProvizoriu2?: string;
}
