package com.eurekabank.repository;

import com.eurekabank.model.Account;
import com.eurekabank.model.Transaction;
import com.eurekabank.websocket.AccountNotificationEndpoint;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReentrantReadWriteLock;

/**
 * Repository for managing bank accounts with concurrent access control.
 * Implements thread-safe operations with read-write locks for each account.
 */
public class AccountRepository {

    private static AccountRepository instance;
    
    // In-memory storage for accounts
    private final Map<String, Account> accounts;
    
    // Individual locks for each account to allow parallel operations on different accounts
    private final Map<String, ReentrantReadWriteLock> accountLocks;
    
    // Global lock for account creation/deletion
    private final ReentrantReadWriteLock globalLock;

    private AccountRepository() {
        this.accounts = new ConcurrentHashMap<>();
        this.accountLocks = new ConcurrentHashMap<>();
        this.globalLock = new ReentrantReadWriteLock();
        initializeSampleAccounts();
    }

    public static synchronized AccountRepository getInstance() {
        if (instance == null) {
            instance = new AccountRepository();
        }
        return instance;
    }

    /**
     * Initialize sample accounts for testing
     */
    private void initializeSampleAccounts() {
        // Account 1 - Main testing account for concurrent access
        Account account1 = new Account("1001", "Juan Pérez García", new BigDecimal("5000.00"));
        accounts.put(account1.getAccountNumber(), account1);
        accountLocks.put(account1.getAccountNumber(), new ReentrantReadWriteLock());

        // Account 2 - Secondary account for parallel operations
        Account account2 = new Account("1002", "María López Rodríguez", new BigDecimal("7500.50"));
        accounts.put(account2.getAccountNumber(), account2);
        accountLocks.put(account2.getAccountNumber(), new ReentrantReadWriteLock());

        // Account 3
        Account account3 = new Account("1003", "Carlos Sánchez Martínez", new BigDecimal("3200.75"));
        accounts.put(account3.getAccountNumber(), account3);
        accountLocks.put(account3.getAccountNumber(), new ReentrantReadWriteLock());

        // Account 4
        Account account4 = new Account("1004", "Ana Torres Vargas", new BigDecimal("12000.00"));
        accounts.put(account4.getAccountNumber(), account4);
        accountLocks.put(account4.getAccountNumber(), new ReentrantReadWriteLock());

        // Account 5
        Account account5 = new Account("1005", "Roberto Méndez Luna", new BigDecimal("850.25"));
        accounts.put(account5.getAccountNumber(), account5);
        accountLocks.put(account5.getAccountNumber(), new ReentrantReadWriteLock());
    }

    /**
     * Get all accounts (read-only view)
     */
    public List<Account> getAllAccounts() {
        globalLock.readLock().lock();
        try {
            return new ArrayList<>(accounts.values());
        } finally {
            globalLock.readLock().unlock();
        }
    }

    /**
     * Get account by number (read-only)
     */
    public Account getAccount(String accountNumber) {
        ReentrantReadWriteLock lock = accountLocks.get(accountNumber);
        if (lock == null) {
            return null;
        }
        
        lock.readLock().lock();
        try {
            return accounts.get(accountNumber);
        } finally {
            lock.readLock().unlock();
        }
    }

    /**
     * Lock an account for exclusive access
     * @return true if lock acquired, false if already locked by another teller
     */
    public boolean lockAccount(String accountNumber, String tellerIdCode) {
        ReentrantReadWriteLock lock = accountLocks.get(accountNumber);
        if (lock == null) {
            return false;
        }

        lock.writeLock().lock();
        try {
            Account account = accounts.get(accountNumber);
            if (account == null) {
                return false;
            }

            // Check if already locked by another teller
            if (account.isLocked() && !tellerIdCode.equals(account.getLockedByTeller())) {
                return false;
            }

            // Lock the account
            account.setLocked(true);
            account.setLockedByTeller(tellerIdCode);
            account.setLockTimestamp(System.currentTimeMillis());
            
            // Notify all connected clients about the lock
            notifyAccountStatusChange(account, "LOCKED");
            
            return true;
        } finally {
            lock.writeLock().unlock();
        }
    }

    /**
     * Unlock an account
     * @return true if unlock successful
     */
    public boolean unlockAccount(String accountNumber, String tellerIdCode) {
        ReentrantReadWriteLock lock = accountLocks.get(accountNumber);
        if (lock == null) {
            return false;
        }

        lock.writeLock().lock();
        try {
            Account account = accounts.get(accountNumber);
            if (account == null) {
                return false;
            }

            // Only the teller who locked can unlock
            if (account.isLocked() && !tellerIdCode.equals(account.getLockedByTeller())) {
                return false;
            }

            // Unlock the account
            account.setLocked(false);
            account.setLockedByTeller(null);
            account.setLockTimestamp(0);
            
            // Notify all connected clients about the unlock
            notifyAccountStatusChange(account, "UNLOCKED");
            
            return true;
        } finally {
            lock.writeLock().unlock();
        }
    }

    /**
     * Check if account is locked
     */
    public boolean isAccountLocked(String accountNumber) {
        Account account = accounts.get(accountNumber);
        return account != null && account.isLocked();
    }

    /**
     * Check if account is locked by specific teller
     */
    public boolean isAccountLockedByTeller(String accountNumber, String tellerIdCode) {
        Account account = accounts.get(accountNumber);
        return account != null && account.isLocked() && tellerIdCode.equals(account.getLockedByTeller());
    }

    /**
     * Perform deposit operation (must have lock)
     */
    public boolean deposit(String accountNumber, String tellerIdCode, BigDecimal amount, String description) {
        ReentrantReadWriteLock lock = accountLocks.get(accountNumber);
        if (lock == null) {
            return false;
        }

        lock.writeLock().lock();
        try {
            Account account = accounts.get(accountNumber);
            if (account == null) {
                return false;
            }

            // Verify lock ownership
            if (!isAccountLockedByTeller(accountNumber, tellerIdCode)) {
                return false;
            }

            // Perform deposit
            account.setBalance(account.getBalance().add(amount));
            
            // Create transaction record
            Transaction transaction = new Transaction(
                generateTransactionId(),
                Transaction.TransactionType.DEPOSIT,
                amount,
                description != null ? description : "Depósito en ventanilla",
                tellerIdCode
            );
            transaction.setBalanceAfter(account.getBalance());
            account.addTransaction(transaction);
            
            // Notify all clients about the transaction
            notifyAccountStatusChange(account, "TRANSACTION");
            
            return true;
        } finally {
            lock.writeLock().unlock();
        }
    }

    /**
     * Perform withdrawal operation (must have lock)
     */
    public boolean withdraw(String accountNumber, String tellerIdCode, BigDecimal amount, String description) {
        ReentrantReadWriteLock lock = accountLocks.get(accountNumber);
        if (lock == null) {
            return false;
        }

        lock.writeLock().lock();
        try {
            Account account = accounts.get(accountNumber);
            if (account == null) {
                return false;
            }

            // Verify lock ownership
            if (!isAccountLockedByTeller(accountNumber, tellerIdCode)) {
                return false;
            }

            // Check sufficient balance
            if (account.getBalance().compareTo(amount) < 0) {
                return false;
            }

            // Perform withdrawal
            account.setBalance(account.getBalance().subtract(amount));
            
            // Create transaction record
            Transaction transaction = new Transaction(
                generateTransactionId(),
                Transaction.TransactionType.WITHDRAWAL,
                amount,
                description != null ? description : "Retiro en ventanilla",
                tellerIdCode
            );
            transaction.setBalanceAfter(account.getBalance());
            account.addTransaction(transaction);
            
            // Notify all clients
            notifyAccountStatusChange(account, "TRANSACTION");
            
            return true;
        } finally {
            lock.writeLock().unlock();
        }
    }

    /**
     * Perform transfer operation (must have lock on source account)
     */
    public boolean transfer(String fromAccountNumber, String toAccountNumber, 
                           String tellerIdCode, BigDecimal amount, String description) {
        // Get locks for both accounts
        ReentrantReadWriteLock fromLock = accountLocks.get(fromAccountNumber);
        ReentrantReadWriteLock toLock = accountLocks.get(toAccountNumber);
        
        if (fromLock == null || toLock == null) {
            return false;
        }

        // Lock in order to prevent deadlocks
        String firstLock = fromAccountNumber.compareTo(toAccountNumber) < 0 ? 
                          fromAccountNumber : toAccountNumber;
        String secondLock = fromAccountNumber.compareTo(toAccountNumber) < 0 ? 
                           toAccountNumber : fromAccountNumber;

        accountLocks.get(firstLock).writeLock().lock();
        try {
            accountLocks.get(secondLock).writeLock().lock();
            try {
                Account fromAccount = accounts.get(fromAccountNumber);
                Account toAccount = accounts.get(toAccountNumber);
                
                if (fromAccount == null || toAccount == null) {
                    return false;
                }

                // Verify lock ownership on source account
                if (!isAccountLockedByTeller(fromAccountNumber, tellerIdCode)) {
                    return false;
                }

                // Check sufficient balance
                if (fromAccount.getBalance().compareTo(amount) < 0) {
                    return false;
                }

                String txId = generateTransactionId();
                
                // Perform transfer
                fromAccount.setBalance(fromAccount.getBalance().subtract(amount));
                toAccount.setBalance(toAccount.getBalance().add(amount));
                
                // Create transaction records
                Transaction outTx = new Transaction(
                    txId + "-OUT",
                    Transaction.TransactionType.TRANSFER_OUT,
                    amount,
                    description != null ? description : "Transferencia enviada",
                    tellerIdCode
                );
                outTx.setBalanceAfter(fromAccount.getBalance());
                outTx.setRelatedAccountNumber(toAccountNumber);
                fromAccount.addTransaction(outTx);
                
                Transaction inTx = new Transaction(
                    txId + "-IN",
                    Transaction.TransactionType.TRANSFER_IN,
                    amount,
                    description != null ? description : "Transferencia recibida",
                    tellerIdCode
                );
                inTx.setBalanceAfter(toAccount.getBalance());
                inTx.setRelatedAccountNumber(fromAccountNumber);
                toAccount.addTransaction(inTx);
                
                // Notify all clients about both accounts
                notifyAccountStatusChange(fromAccount, "TRANSACTION");
                notifyAccountStatusChange(toAccount, "TRANSACTION");
                
                return true;
            } finally {
                accountLocks.get(secondLock).writeLock().unlock();
            }
        } finally {
            accountLocks.get(firstLock).writeLock().unlock();
        }
    }

    /**
     * Generate unique transaction ID
     */
    private String generateTransactionId() {
        return "TXN" + System.currentTimeMillis() + "-" + 
               String.format("%04d", (int)(Math.random() * 10000));
    }

    /**
     * Notify all WebSocket clients about account status change
     */
    private void notifyAccountStatusChange(Account account, String eventType) {
        try {
            AccountNotificationEndpoint.broadcastAccountUpdate(account, eventType);
        } catch (Exception e) {
            System.err.println("Error broadcasting account update: " + e.getMessage());
        }
    }

    /**
     * Force unlock all accounts locked by a specific teller
     * (useful when a teller disconnects unexpectedly)
     */
    public void forceUnlockByTeller(String tellerIdCode) {
        for (Account account : accounts.values()) {
            if (account.isLocked() && tellerIdCode.equals(account.getLockedByTeller())) {
                ReentrantReadWriteLock lock = accountLocks.get(account.getAccountNumber());
                if (lock != null) {
                    lock.writeLock().lock();
                    try {
                        account.setLocked(false);
                        account.setLockedByTeller(null);
                        account.setLockTimestamp(0);
                        notifyAccountStatusChange(account, "UNLOCKED");
                    } finally {
                        lock.writeLock().unlock();
                    }
                }
            }
        }
    }
}
