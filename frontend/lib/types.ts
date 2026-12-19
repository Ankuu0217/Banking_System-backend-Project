/** Types mirroring the Express backend's actual response shapes. */

export interface SessionUser {
  _id: string;
  name: string;
  email: string;
}

export type AccountStatus = "ACTIVE" | "FROZEN" | "CLOSED";

export interface BankAccount {
  _id: string;
  user: string;
  status: AccountStatus;
  currency: string; // backend defaults to "INR"
  createdAt?: string;
  updatedAt?: string;
  /** True when this entry came from this browser's device-local cache rather
   *  than the backend's account listing. */
  deviceLocal?: boolean;
}

export type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED" | "REVERSED";

export interface BankTransaction {
  _id: string;
  fromAccount: string;
  toAccount: string;
  amount: number;
  status: TransactionStatus;
  idempotencyKey: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Every backend response carries { success, message } plus a payload. */
export interface ApiEnvelope {
  success: boolean;
  message: string;
  /** Frontend/BFF-only machine-readable code, e.g. BACKEND_UNREACHABLE. */
  code?: string;
  [key: string]: unknown;
}

export interface AuthResponse extends ApiEnvelope {
  user: SessionUser;
  // NOTE: the backend also returns `token`, but the BFF strips it before it
  // ever reaches the browser. It lives only in an httpOnly cookie.
}

export interface CreateAccountResponse extends ApiEnvelope {
  account: BankAccount;
}

export interface GetAccountsResponse extends ApiEnvelope {
  accounts: BankAccount[];
}

export interface BalanceResponse extends ApiEnvelope {
  balance: number;
}

export interface TransferResponse extends ApiEnvelope {
  transaction?: BankTransaction;
}

/** Device-local receipt (localStorage). The backend has no transaction-history
 *  endpoint, so these are labelled as device-local everywhere in the UI. */
export interface LocalReceipt {
  id: string;
  kind: "transfer" | "initial-funds";
  transactionId?: string;
  fromAccount?: string;
  toAccount: string;
  amount: number;
  status: string;
  idempotencyKey: string;
  message: string;
  createdAt: string; // ISO string, device clock
}
