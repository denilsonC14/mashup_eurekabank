// Bank Account Types
export interface Account {
  accountNumber: string;
  ownerName: string;
  balance: number;
  locked: boolean;
  lockedByTeller: string | null;
  lockTimestamp: number;
  recentTransactions: Transaction[];
}

export interface Transaction {
  transactionId: string;
  type: TransactionType;
  amount: number;
  timestamp: string;
  description: string;
  performedByTeller: string;
  balanceAfter: number;
  relatedAccountNumber?: string;
}

export type TransactionType = 
  | 'DEPOSIT' 
  | 'WITHDRAWAL' 
  | 'TRANSFER_IN' 
  | 'TRANSFER_OUT' 
  | 'INQUIRY';

export interface OperationResult {
  success: boolean;
  message: string;
  transactionId?: string;
  account?: Account;
}

// WebSocket Message Types
export interface WebSocketMessage {
  type: 'INITIAL_STATE' | 'LOCKED' | 'UNLOCKED' | 'TRANSACTION' | 'registered' | 'pong';
  account?: Account;
  accounts?: Account[];
  message?: string;
  timestamp: number;
}

// Teller Types
export interface Teller {
  id: string;
  name: string;
  windowNumber: number;
}

// Operation Types
export type OperationType = 'deposit' | 'withdraw' | 'transfer' | 'inquiry';

export interface PendingOperation {
  type: OperationType;
  accountNumber: string;
  amount?: number;
  toAccountNumber?: string;
  description?: string;
}
