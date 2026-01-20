package com.eurekabank.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.io.Serializable;

/**
 * Represents the result of a bank operation
 */
@XmlRootElement(name = "OperationResult")
@XmlAccessorType(XmlAccessType.FIELD)
public class OperationResult implements Serializable {

    @XmlElement(required = true)
    private boolean success;

    @XmlElement(required = true)
    private String message;

    @XmlElement
    private String transactionId;

    @XmlElement
    private Account account;

    public OperationResult() {
    }

    public OperationResult(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public OperationResult(boolean success, String message, Account account) {
        this.success = success;
        this.message = message;
        this.account = account;
    }

    public OperationResult(boolean success, String message, String transactionId, Account account) {
        this.success = success;
        this.message = message;
        this.transactionId = transactionId;
        this.account = account;
    }

    // Getters and Setters
    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }

    public Account getAccount() {
        return account;
    }

    public void setAccount(Account account) {
        this.account = account;
    }

    @Override
    public String toString() {
        return "OperationResult{" +
                "success=" + success +
                ", message='" + message + '\'' +
                ", transactionId='" + transactionId + '\'' +
                '}';
    }
}
