export type Role = 'admin' | 'analyst' | 'viewer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface DbMetrics {
  avgConnections: number;
  maxConnections: number;
  cpuUtilization: number;
  queryRate: number;
  lastAccessAt?: string | null;
  uptimeDays: number;
}

export interface DbInstance {
  id: string;
  name: string;
  provider: string;
  engine: string;
  region: string;
  instanceClass: string;
  vcpus: number;
  memoryGb: number;
  storageGb: number;
  status: string;
  endpoint?: string;
  tags?: Record<string, string>;
  costPerHour: number;
  costPerMonth: number;
  currency: string;
  unusedScore: number;
  isUnused: boolean;
  unusedReasons: string[];
  metrics: DbMetrics;
  lastScanAt?: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ProviderBreakdown {
  provider?: string;
  engine?: string;
  cost: number;
  count: number;
}

export interface CostSnapshot {
  _id?: string;
  date: string;
  totalCostPerMonth: number;
  totalInstances: number;
  unusedInstances: number;
  potentialSavingsPerMonth: number;
  byProvider: ProviderBreakdown[];
  byEngine: ProviderBreakdown[];
}

export interface DashboardSummary {
  totalCostPerMonth: number;
  totalInstances: number;
  unusedInstances: number;
  potentialSavingsPerMonth: number;
  latestSnapshot: CostSnapshot | null;
}

export interface Recommendation {
  id: string;
  type: 'DELETE' | 'RIGHTSIZE' | 'PAUSE' | 'KEEP';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'APPLIED';
  estimatedMonthlySavings: number;
  confidence: number;
  reason: string;
  createdAt?: string;
  instanceId: {
    name: string;
    engine: string;
    provider: string;
    region: string;
    instanceClass: string;
    costPerMonth: number;
    unusedScore: number;
    isUnused: boolean;
  };
}

export interface CloudAccount {
  id: string;
  name: string;
  provider: string;
  regions: string[];
  isActive: boolean;
  lastScanAt: string | null;
  lastScanStatus: 'never' | 'success' | 'failed';
  lastScanError: string | null;
  hasCredentials: boolean;
}

export interface ProviderInfo {
  name: string;
  label: string;
  available: boolean;
  unavailableReason?: string;
}

export interface AppAlert {
  id: string;
  type: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  message: string;
  isRead: boolean;
  createdAt: string;
  instanceId?: { name: string } | null;
}
