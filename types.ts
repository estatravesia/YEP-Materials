
export type UserRole = 'worker' | 'admin' | 'crew_chief';
export type Language = 'en' | 'es';

export interface User {
  id: string;
  name: string;
  role: UserRole;
}

export interface Material {
  id: string;
  name: string;
  expectedQuantity: number;
  deliveredQuantity?: number;
  vendor?: string;
  note?: string;
  discrepancyPhotoUrl?: string; // Legacy support
  discrepancyPhotoUrls?: string[]; // Multiple photos support
  status: 'pending' | 'delivered' | 'discrepancy' | 'missing';
  reconciled?: boolean;
}

export interface Job {
  id: string;
  name: string;
  address: string;
  date: string; // ISO string YYYY-MM-DD
  materials: Material[];
  photoUrl?: string;
  descriptionPhotoUrls?: string[];
  materialsPhotoUrl?: string; // Legacy field
  materialsPhotoUrls?: string[]; // Multiple photos support
  isVerified: boolean;
  materialsVerified?: boolean;
  descriptionVerified?: boolean;
  salespersonVerified?: boolean;
  salespersonReconciled?: boolean;
  assignedTo?: string; // Worker ID
  labor?: string;
  salesman?: string;
  jobDescription?: string;
  extraInstructions?: string[]; // Dynamic text fields for instructions
  jobType?: string;
  vendorReports?: Record<string, 'delivered' | 'not_delivered'>;
  salespersonNotes?: string;
  salespersonPhotoUrls?: string[];
}

export interface DiscrepancyReport {
  jobId: string;
  jobName: string;
  date: string;
  items: {
    materialName: string;
    expected: number;
    actual: number;
    difference: number;
    note?: string;
    discrepancyPhotoUrl?: string;
    discrepancyPhotoUrls?: string[];
    vendor?: string;
  }[];
}
