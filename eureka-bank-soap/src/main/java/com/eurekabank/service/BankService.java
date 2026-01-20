package com.eurekabank.service;

import com.eurekabank.model.Account;
import com.eurekabank.model.AccountList;
import com.eurekabank.model.OperationResult;
import com.eurekabank.repository.AccountRepository;

import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
import jakarta.jws.WebResult;
import jakarta.jws.WebService;
import jakarta.jws.soap.SOAPBinding;
import java.math.BigDecimal;

/**
 * SOAP Web Service for Eureka Bank operations.
 * Provides banking operations with concurrent access control.
 */
@WebService(
    name = "BankService",
    serviceName = "EurekaBankService",
    portName = "BankServicePort",
    targetNamespace = "http://eurekabank.com/soap"
)
@SOAPBinding(style = SOAPBinding.Style.DOCUMENT)
public class BankService {

    private final AccountRepository repository;

    public BankService() {
        this.repository = AccountRepository.getInstance();
    }

    /**
     * Get all accounts in the system
     */
    @WebMethod(operationName = "getAllAccounts")
    @WebResult(name = "accounts")
    public AccountList getAllAccounts() {
        return new AccountList(repository.getAllAccounts());
    }

    /**
     * Get a specific account by account number
     */
    @WebMethod(operationName = "getAccount")
    @WebResult(name = "account")
    public Account getAccount(
            @WebParam(name = "accountNumber") String accountNumber) {
        return repository.getAccount(accountNumber);
    }

    /**
     * Lock an account for exclusive access by a teller
     */
    @WebMethod(operationName = "lockAccount")
    @WebResult(name = "result")
    public OperationResult lockAccount(
            @WebParam(name = "accountNumber") String accountNumber,
            @WebParam(name = "tellerId") String tellerId) {
        
        if (accountNumber == null || accountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta es requerido");
        }
        
        if (tellerId == null || tellerId.trim().isEmpty()) {
            return new OperationResult(false, "El ID del cajero es requerido");
        }

        Account account = repository.getAccount(accountNumber);
        if (account == null) {
            return new OperationResult(false, "Cuenta no encontrada: " + accountNumber);
        }

        if (account.isLocked() && !tellerId.equals(account.getLockedByTeller())) {
            return new OperationResult(false, 
                "La cuenta está siendo utilizada por otro cajero: " + account.getLockedByTeller(),
                account);
        }

        boolean locked = repository.lockAccount(accountNumber, tellerId);
        
        if (locked) {
            Account updatedAccount = repository.getAccount(accountNumber);
            return new OperationResult(true, 
                "Cuenta bloqueada exitosamente para " + tellerId, 
                updatedAccount);
        } else {
            return new OperationResult(false, 
                "No se pudo bloquear la cuenta. Puede estar en uso por otro cajero.",
                repository.getAccount(accountNumber));
        }
    }

    /**
     * Unlock an account
     */
    @WebMethod(operationName = "unlockAccount")
    @WebResult(name = "result")
    public OperationResult unlockAccount(
            @WebParam(name = "accountNumber") String accountNumber,
            @WebParam(name = "tellerId") String tellerId) {
        
        if (accountNumber == null || accountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta es requerido");
        }
        
        if (tellerId == null || tellerId.trim().isEmpty()) {
            return new OperationResult(false, "El ID del cajero es requerido");
        }

        Account account = repository.getAccount(accountNumber);
        if (account == null) {
            return new OperationResult(false, "Cuenta no encontrada: " + accountNumber);
        }

        boolean unlocked = repository.unlockAccount(accountNumber, tellerId);
        
        if (unlocked) {
            Account updatedAccount = repository.getAccount(accountNumber);
            return new OperationResult(true, 
                "Cuenta desbloqueada exitosamente", 
                updatedAccount);
        } else {
            return new OperationResult(false, 
                "No se pudo desbloquear la cuenta. Solo el cajero que la bloqueó puede desbloquearla.",
                account);
        }
    }

    /**
     * Perform a deposit operation
     */
    @WebMethod(operationName = "deposit")
    @WebResult(name = "result")
    public OperationResult deposit(
            @WebParam(name = "accountNumber") String accountNumber,
            @WebParam(name = "tellerId") String tellerId,
            @WebParam(name = "amount") BigDecimal amount,
            @WebParam(name = "description") String description) {
        
        // Validate inputs
        if (accountNumber == null || accountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta es requerido");
        }
        
        if (tellerId == null || tellerId.trim().isEmpty()) {
            return new OperationResult(false, "El ID del cajero es requerido");
        }
        
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new OperationResult(false, "El monto debe ser mayor a cero");
        }

        Account account = repository.getAccount(accountNumber);
        if (account == null) {
            return new OperationResult(false, "Cuenta no encontrada: " + accountNumber);
        }

        // Check if account is locked by this teller
        if (!repository.isAccountLockedByTeller(accountNumber, tellerId)) {
            return new OperationResult(false, 
                "La cuenta debe estar bloqueada por este cajero para realizar operaciones",
                account);
        }

        // Simulate processing time (optional)
        simulateProcessingTime();

        boolean success = repository.deposit(accountNumber, tellerId, amount, description);
        
        if (success) {
            Account updatedAccount = repository.getAccount(accountNumber);
            return new OperationResult(true, 
                String.format("Depósito de $%.2f realizado exitosamente", amount), 
                updatedAccount.getRecentTransactions().get(0).getTransactionId(),
                updatedAccount);
        } else {
            return new OperationResult(false, "Error al realizar el depósito", account);
        }
    }

    /**
     * Perform a withdrawal operation
     */
    @WebMethod(operationName = "withdraw")
    @WebResult(name = "result")
    public OperationResult withdraw(
            @WebParam(name = "accountNumber") String accountNumber,
            @WebParam(name = "tellerId") String tellerId,
            @WebParam(name = "amount") BigDecimal amount,
            @WebParam(name = "description") String description) {
        
        // Validate inputs
        if (accountNumber == null || accountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta es requerido");
        }
        
        if (tellerId == null || tellerId.trim().isEmpty()) {
            return new OperationResult(false, "El ID del cajero es requerido");
        }
        
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new OperationResult(false, "El monto debe ser mayor a cero");
        }

        Account account = repository.getAccount(accountNumber);
        if (account == null) {
            return new OperationResult(false, "Cuenta no encontrada: " + accountNumber);
        }

        // Check if account is locked by this teller
        if (!repository.isAccountLockedByTeller(accountNumber, tellerId)) {
            return new OperationResult(false, 
                "La cuenta debe estar bloqueada por este cajero para realizar operaciones",
                account);
        }

        // Check sufficient balance
        if (account.getBalance().compareTo(amount) < 0) {
            return new OperationResult(false, 
                String.format("Fondos insuficientes. Saldo disponible: $%.2f", account.getBalance()),
                account);
        }

        // Simulate processing time
        simulateProcessingTime();

        boolean success = repository.withdraw(accountNumber, tellerId, amount, description);
        
        if (success) {
            Account updatedAccount = repository.getAccount(accountNumber);
            return new OperationResult(true, 
                String.format("Retiro de $%.2f realizado exitosamente", amount), 
                updatedAccount.getRecentTransactions().get(0).getTransactionId(),
                updatedAccount);
        } else {
            return new OperationResult(false, "Error al realizar el retiro", account);
        }
    }

    /**
     * Perform a transfer operation
     */
    @WebMethod(operationName = "transfer")
    @WebResult(name = "result")
    public OperationResult transfer(
            @WebParam(name = "fromAccountNumber") String fromAccountNumber,
            @WebParam(name = "toAccountNumber") String toAccountNumber,
            @WebParam(name = "tellerId") String tellerId,
            @WebParam(name = "amount") BigDecimal amount,
            @WebParam(name = "description") String description) {
        
        // Validate inputs
        if (fromAccountNumber == null || fromAccountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta origen es requerido");
        }
        
        if (toAccountNumber == null || toAccountNumber.trim().isEmpty()) {
            return new OperationResult(false, "El número de cuenta destino es requerido");
        }
        
        if (fromAccountNumber.equals(toAccountNumber)) {
            return new OperationResult(false, "Las cuentas de origen y destino deben ser diferentes");
        }
        
        if (tellerId == null || tellerId.trim().isEmpty()) {
            return new OperationResult(false, "El ID del cajero es requerido");
        }
        
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            return new OperationResult(false, "El monto debe ser mayor a cero");
        }

        Account fromAccount = repository.getAccount(fromAccountNumber);
        Account toAccount = repository.getAccount(toAccountNumber);
        
        if (fromAccount == null) {
            return new OperationResult(false, "Cuenta origen no encontrada: " + fromAccountNumber);
        }
        
        if (toAccount == null) {
            return new OperationResult(false, "Cuenta destino no encontrada: " + toAccountNumber);
        }

        // Check if source account is locked by this teller
        if (!repository.isAccountLockedByTeller(fromAccountNumber, tellerId)) {
            return new OperationResult(false, 
                "La cuenta origen debe estar bloqueada por este cajero para realizar transferencias",
                fromAccount);
        }

        // Check sufficient balance
        if (fromAccount.getBalance().compareTo(amount) < 0) {
            return new OperationResult(false, 
                String.format("Fondos insuficientes. Saldo disponible: $%.2f", fromAccount.getBalance()),
                fromAccount);
        }

        // Simulate processing time
        simulateProcessingTime();

        boolean success = repository.transfer(fromAccountNumber, toAccountNumber, tellerId, amount, description);
        
        if (success) {
            Account updatedFromAccount = repository.getAccount(fromAccountNumber);
            return new OperationResult(true, 
                String.format("Transferencia de $%.2f a cuenta %s realizada exitosamente", amount, toAccountNumber), 
                updatedFromAccount.getRecentTransactions().get(0).getTransactionId(),
                updatedFromAccount);
        } else {
            return new OperationResult(false, "Error al realizar la transferencia", fromAccount);
        }
    }

    /**
     * Get account movements/transactions
     */
    @WebMethod(operationName = "getAccountMovements")
    @WebResult(name = "account")
    public Account getAccountMovements(
            @WebParam(name = "accountNumber") String accountNumber) {
        return repository.getAccount(accountNumber);
    }

    /**
     * Check if account is available (not locked)
     */
    @WebMethod(operationName = "isAccountAvailable")
    @WebResult(name = "result")
    public OperationResult isAccountAvailable(
            @WebParam(name = "accountNumber") String accountNumber) {
        
        Account account = repository.getAccount(accountNumber);
        if (account == null) {
            return new OperationResult(false, "Cuenta no encontrada: " + accountNumber);
        }
        
        if (account.isLocked()) {
            return new OperationResult(false, 
                "La cuenta está siendo utilizada por: " + account.getLockedByTeller(),
                account);
        }
        
        return new OperationResult(true, "Cuenta disponible", account);
    }

    /**
     * Simulate processing time for operations (2-5 seconds)
     */
    private void simulateProcessingTime() {
        try {
            // Random delay between 2-5 seconds to simulate real banking operations
            long delay = 2000 + (long)(Math.random() * 3000);
            Thread.sleep(delay);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
