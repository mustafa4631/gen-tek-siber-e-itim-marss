export interface HighSchool {
  id: string;
  schoolName: string;
  district: string;
  lat: number;
  lng: number;
  mebHost?: string;
}

export interface DistrictGeo {
  name: string;
  centroid: [number, number];
  rings: number[][][];
}

export interface TrainingSession {
  id: string;
  schoolId: string;
  schoolName: string;
  district: string;
  date: string; // YYYY-MM-DD
  studentCount: number;
  trainerName?: string;
  units?: string[];
  notes?: string;
  lat: number;
  lng: number;
}

export interface CurriculumUnit {
  id: string;
  code: string;
  title: string;
  level: 'Temel' | 'Orta' | 'İleri';
  durationMinutes: number;
  summary: string;
  topics: string[];
  accentColor: string;
}
