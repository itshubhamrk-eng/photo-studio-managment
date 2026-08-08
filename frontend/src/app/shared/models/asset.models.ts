export type AssetCategory =
  | 'CAMERA' | 'LENS' | 'DRONE' | 'GIMBAL' | 'COMPUTER'
  | 'STORAGE_DEVICE' | 'LIGHTING_EQUIPMENT' | 'AUDIO_EQUIPMENT'
  | 'ACCESSORIES' | 'OFFICE_EQUIPMENT' | 'OTHER';

export type AssetStatus =
  | 'AVAILABLE' | 'ASSIGNED' | 'UNDER_REPAIR' | 'LOST' | 'DAMAGED' | 'RETIRED';

export type AssetCondition = 'EXCELLENT' | 'GOOD' | 'AVERAGE' | 'POOR';

export type AssignmentStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE';

export type ServiceType = 'CLEANING' | 'REPAIR' | 'REPLACEMENT' | 'UPGRADE';

export interface Asset {
  id: number;
  studioId: number;
  assetCode: string;
  assetName: string;
  category: AssetCategory;
  brand: string;
  model: string;
  serialNumber: string;
  purchaseDate: string;
  purchasePrice: number;
  warrantyExpiryDate: string;
  vendorName: string;
  assetStatus: AssetStatus;
  assetCondition: AssetCondition;
  remarks: string;
  qrCodeData: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface AssetAssignment {
  id: number;
  assetId: number;
  assetCode: string;
  assetName: string;
  assetCategory: AssetCategory;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  assignedDate: string;
  expectedReturnDate: string;
  actualReturnDate: string;
  assignmentStatus: AssignmentStatus;
  assignmentRemarks: string;
  returnRemarks: string;
  conditionOnReturn: AssetCondition;
  assignedBy: string;
  createdAt: string;
}

export interface AssetMaintenance {
  id: number;
  assetId: number;
  assetCode: string;
  assetName: string;
  serviceDate: string;
  serviceType: ServiceType;
  vendor: string;
  amount: number;
  notes: string;
  createdBy: string;
  createdAt: string;
}

export interface AssetDashboardStats {
  totalAssets: number;
  availableAssets: number;
  assignedAssets: number;
  underRepairAssets: number;
  lostAssets: number;
  damagedAssets: number;
  retiredAssets: number;
  totalAssetValue: number;
  warrantyExpiringIn30Days: number;
}

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  CAMERA: 'Camera',
  LENS: 'Lens',
  DRONE: 'Drone',
  GIMBAL: 'Gimbal',
  COMPUTER: 'Computer',
  STORAGE_DEVICE: 'Storage Device',
  LIGHTING_EQUIPMENT: 'Lighting Equipment',
  AUDIO_EQUIPMENT: 'Audio Equipment',
  ACCESSORIES: 'Accessories',
  OFFICE_EQUIPMENT: 'Office Equipment',
  OTHER: 'Other'
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  AVAILABLE: 'Available',
  ASSIGNED: 'Assigned',
  UNDER_REPAIR: 'Under Repair',
  LOST: 'Lost',
  DAMAGED: 'Damaged',
  RETIRED: 'Retired'
};

export const ASSET_CONDITION_LABELS: Record<AssetCondition, string> = {
  EXCELLENT: 'Excellent',
  GOOD: 'Good',
  AVERAGE: 'Average',
  POOR: 'Poor'
};

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  CLEANING: 'Cleaning',
  REPAIR: 'Repair',
  REPLACEMENT: 'Replacement',
  UPGRADE: 'Upgrade'
};
