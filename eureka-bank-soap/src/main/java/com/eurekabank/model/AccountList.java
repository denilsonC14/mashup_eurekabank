package com.eurekabank.model;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.io.Serializable;
import java.util.ArrayList;
import java.util.List;

/**
 * Wrapper class for a list of accounts
 */
@XmlRootElement(name = "AccountList")
@XmlAccessorType(XmlAccessType.FIELD)
public class AccountList implements Serializable {

    @XmlElement(name = "account")
    private List<Account> accounts;

    public AccountList() {
        this.accounts = new ArrayList<>();
    }

    public AccountList(List<Account> accounts) {
        this.accounts = accounts;
    }

    public List<Account> getAccounts() {
        return accounts;
    }

    public void setAccounts(List<Account> accounts) {
        this.accounts = accounts;
    }

    public void addAccount(Account account) {
        if (this.accounts == null) {
            this.accounts = new ArrayList<>();
        }
        this.accounts.add(account);
    }
}
