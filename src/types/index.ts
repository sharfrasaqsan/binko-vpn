export type UserRole = "user" | "admin";

export type OrderType = "new" | "renewal";
export type OrderStatus = "pending" | "processing" | "approved" | "rejected";
export type SubscriptionStatus = "active" | "expired" | "disabled";

/**
 * Supports Firestore Timestamp objects (client or admin), ISO strings,
 * epoch milliseconds, or Date instances.
 */
export type FirestoreTimestamp =
  | number
  | string
  | Date
  | {
      seconds: number;
      nanoseconds: number;
      toDate: () => Date;
    };

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: UserRole;
  createdAt: FirestoreTimestamp;
}

export type CarrierName = "SLT" | "Airtel" | "Dialog" | "Hutch" | "Mobitel";

export interface PricingTier {
  label: string;
  gbLimit: number;
  priceLkr: number;
}

export interface VpnPackage {
  id: string;
  name: string;
  description: string;
  carrier?: CarrierName;
  badge?: string;
  serverLabel?: string;
  validityLabel?: string;
  p2pRestricted?: boolean;
  highlights?: string[];
  pricingTiers?: PricingTier[];
  recommendedTierGb?: 50 | 150 | 0;
  ispActivationNote?: string;
  priceLkr: number;
  /** 0 indicates unlimited data */
  gbLimit: number;
  durationDays: number;
  /** 0 indicates unlimited devices */
  deviceLimit: number;
  inboundIds: number[];
  active: boolean;
  popular: boolean;
  sortOrder: number;
  updatedAt?: FirestoreTimestamp;
}

export interface PackageSnapshot {
  name: string;
  priceLkr: number;
  gbLimit: number;
  durationDays: number;
  deviceLimit: number;
  inboundIds: number[];
}

export interface Order {
  id: string;
  userId: string;
  userEmail: string;
  packageId: string;
  packageSnapshot: PackageSnapshot;
  orderType: OrderType;
  targetSubscriptionId?: string;
  amountLkr: number;
  bankReference?: string;
  slipUrl: string;
  slipStoragePath: string;
  status: OrderStatus;
  rejectionReason?: string;
  createdAt: FirestoreTimestamp;
  reviewedAt?: FirestoreTimestamp;
  reviewedBy?: string;
}

export interface Subscription {
  id: string;
  userId: string;
  packageName: string;
  status: SubscriptionStatus;
  xuiClientEmail: string;
  xuiUuid: string;
  xuiSubId: string;
  vlessLink: string;
  subscriptionUrl: string;
  gbLimit: number;
  durationDays: number;
  expiresAt: FirestoreTimestamp;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branch: string;
  instructions: string;
}

export interface VerifiedUser {
  uid: string;
  email: string;
  role: UserRole;
}
