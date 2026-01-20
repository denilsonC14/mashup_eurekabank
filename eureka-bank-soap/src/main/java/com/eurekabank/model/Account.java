package com.eurekabank.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Represents a bank account with locking mechanism for concurrent access
 */
@XmlRootElement(name = "Account")
@XmlAccessorType(XmlAccessType.FIELD)
public class Account implements Serializable {
    
    @XmlElement(required = true)
    private String accountNumber;
    
    @XmlElement(required = true)
    private String ownerName;
    
    @XmlElement(required = true)
    private BigDecimal balance;
    
    @XmlElement
    private boolean locked;
    
    @XmlElement
    private String lockedByTeller;
    
    @XmlElement
    private long lockTimestamp;
    
    @XmlElement
    private List<Transaction> recentTransactions;

    public Account() {
        this.recentTransactions = new ArrayList<>();
        this.locked = false;
        this.balance = BigDecimal.ZERO;
    }

    public Account(String accountNumber, String ownerName, BigDecimal balance) {
        this();
        this.accountNumber = accountNumber;
        this.ownerName = ownerName;
        this.balance = balance;
    }

    // Getters and Setters
    public String getAccountNumber() {
        return accountNumber;
    }

    public void setAccountNumber(String accountNumber) {
        this.accountNumber = accountNumber;
    }

    public String getOwnerName() {
        return ownerName;
    }

    public void setOwnerName(String ownerName) {
        this.ownerName = ownerName;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public void setBalance(BigDecimal balance) {
        this.balance = balance;
    }

    public boolean isLocked() {
        return locked;
    }

    public void setLocked(boolean locked) {
        this.locked = locked;
    }

    public String getLockedByTeller() {
        return lockedByTeller;
    }

    public void setLockedByTeller(String lockedByTeller) {
        this.lockedByTeller = lockedByTeller;
    }

    public long getLockTimestamp() {
        return lockTimestamp;
    }

    public void setLockTimestamp(long lockTimestamp) {
        this.lockTimestamp = lockTimestamp;
    }

    public List<Transaction> getRecentTransactions() {
        return recentTransactions;
    }

    public void setRecentTransactions(List<Transaction> recentTransactions) {
        this.recentTransactions = recentTransactions;
    }

    public void addTransaction(Transaction transaction) {
        if (this.recentTransactions == null) {
            this.recentTransactions = new ArrayList<>();
        }
        this.recentTransactions.add(0, transaction);
        // Keep only last 10 transactions
        if (this.recentTransactions.size() > 10) {
            this.recentTransactions = new ArrayList<>(this.recentTransactions.subList(0, 10));
        }
    }

    @Override
    public String toString() {
        return "Account{" +
                "accountNumber='" + accountNumber + '\'' +
                ", ownerName='" + ownerName + '\'' +
                ", balance=" + balance +
                ", locked=" + locked +
                ", lockedByTeller='" + lockedByTeller + '\'' +
                '}';
    }
}
