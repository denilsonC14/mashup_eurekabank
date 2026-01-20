package com.eurekabank.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Represents a bank transaction
 */
@XmlRootElement(name = "Transaction")
@XmlAccessorType(XmlAccessType.FIELD)
public class Transaction implements Serializable {

    public enum TransactionType {
        DEPOSIT,
        WITHDRAWAL,
        TRANSFER_IN,
        TRANSFER_OUT,
        INQUIRY
    }

    @XmlElement(required = true)
    private String transactionId;

    @XmlElement(required = true)
    private TransactionType type;

    @XmlElement(required = true)
    private BigDecimal amount;

    @XmlElement(required = true)
    private String timestamp;

    @XmlElement
    private String description;

    @XmlElement
    private String performedByTeller;

    @XmlElement
    private BigDecimal balanceAfter;

    @XmlElement
    private String relatedAccountNumber;

    public Transaction() {
        this.timestamp = LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }

    public Transaction(String transactionId, TransactionType type, BigDecimal amount, 
                       String description, String performedByTeller) {
        this();
        this.transactionId = transactionId;
        this.type = type;
        this.amount = amount;
        this.description = description;
        this.performedByTeller = performedByTeller;
    }

    // Getters and Setters
    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        this.type = type;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getPerformedByTeller() {
        return performedByTeller;
    }

    public void setPerformedByTeller(String performedByTeller) {
        this.performedByTeller = performedByTeller;
    }

    public BigDecimal getBalanceAfter() {
        return balanceAfter;
    }

    public void setBalanceAfter(BigDecimal balanceAfter) {
        this.balanceAfter = balanceAfter;
    }

    public String getRelatedAccountNumber() {
        return relatedAccountNumber;
    }

    public void setRelatedAccountNumber(String relatedAccountNumber) {
        this.relatedAccountNumber = relatedAccountNumber;
    }

    @Override
    public String toString() {
        return "Transaction{" +
                "transactionId='" + transactionId + '\'' +
                ", type=" + type +
                ", amount=" + amount +
                ", timestamp='" + timestamp + '\'' +
                ", description='" + description + '\'' +
                '}';
    }
}
