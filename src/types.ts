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
  notes?: string;
  lat: number;
  lng: number;
}
