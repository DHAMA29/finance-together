export type TxStatus =
  | "waiting_verification"
  | "verifying"
  | "verified"
  | "rejected"
  | "manual_review";

export interface Goal {
  id: string;
  nama: string;
  harga: number;
  gambar?: string;
  terkumpul: number;
  createdAt: number;
}

export interface Tx {
  id: string;
  goalId: string;
  goalNama: string;
  amount: number;
  status: TxStatus;
  userUid: string;
  userEmail: string;
  userName: string;
  proofId?: string;
  hasProof: boolean;
  adminNote?: string;
  createdAt: number;
  verifiedAt?: number;
  verifiedBy?: string;
}

export interface Proof {
  id: string;
  txId: string;
  imageBase64: string;
  mime: string;
  sizeBytes: number;
  uploadedBy: string;
  createdAt: number;
}

export interface Whitelist {
  emails: string[];
  admins: string[];
  updatedAt?: number;
}

export interface SystemCfg {
  devMode?: boolean;
  updatedAt?: number;
  updatedBy?: string;
}

export interface PaymentCfg {
  qrisImage?: string;
  accountName?: string;
  bankName?: string;
  note?: string;
  updatedAt?: number;
}

export interface EmailCfg {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  bankSenderContains: string;
  subjectKeyword: string;
  updatedAt?: number;
}

export interface AuditEntry {
  id: string;
  action: string;
  detail: string;
  by: string;
  at: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: "member" | "admin";
  lastLogin?: number;
}
