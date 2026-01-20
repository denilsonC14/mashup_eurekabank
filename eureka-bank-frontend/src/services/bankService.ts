import { Account, OperationResult } from '@/types/bank';

const SOAP_ENDPOINT = 'http://10.40.15.168:8080/eureka-bank/services/BankService';

/**
 * Build SOAP envelope for a request
 */
function buildSoapEnvelope(operation: string, params: Record<string, string | number>): string {
  const paramXml = Object.entries(params)
    .map(([key, value]) => `<${key}>${value}</${key}>`)
    .join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
                  xmlns:soap="http://eurekabank.com/soap">
  <soapenv:Header/>
  <soapenv:Body>
    <soap:${operation}>
      ${paramXml}
    </soap:${operation}>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Parse SOAP response and extract data
 */
function parseSoapResponse(xmlText: string): any {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
  
  // Check for SOAP fault
  const fault = xmlDoc.querySelector('Fault, faultstring');
  if (fault) {
    throw new Error(fault.textContent || 'SOAP Fault');
  }

  // Extract body content
  const body = xmlDoc.querySelector('Body');
  if (!body) {
    throw new Error('Invalid SOAP response');
  }

  return parseXmlElement(body.firstElementChild);
}

/**
 * Recursively parse XML element to JavaScript object
 */
function parseXmlElement(element: Element | null): any {
  if (!element) return null;

  const result: any = {};
  
  for (const child of Array.from(element.children)) {
    const name = child.localName;
    const value = child.children.length > 0 
      ? parseXmlElement(child)
      : parseValue(child.textContent);

    // Handle arrays (multiple elements with same name)
    if (result[name] !== undefined) {
      if (!Array.isArray(result[name])) {
        result[name] = [result[name]];
      }
      result[name].push(value);
    } else {
      result[name] = value;
    }
  }

  return Object.keys(result).length > 0 ? result : element.textContent;
}

/**
 * Parse string value to appropriate type
 */
function parseValue(value: string | null): any {
  if (value === null) return null;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return parseFloat(value);
  return value;
}

/**
 * Make SOAP request
 */
async function soapRequest(operation: string, params: Record<string, string | number> = {}): Promise<any> {
  const envelope = buildSoapEnvelope(operation, params);
  
  const response = await fetch(SOAP_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'SOAPAction': `"${operation}"`,
    },
    body: envelope,
  });

  if (!response.ok) {
    throw new Error(`SOAP request failed: ${response.status} ${response.statusText}`);
  }

  const xmlText = await response.text();
  return parseSoapResponse(xmlText);
}

/**
 * Bank Service API
 */
export const bankService = {
  /**
   * Get all accounts
   */
  async getAllAccounts(): Promise<Account[]> {
    try {
      const result = await soapRequest('getAllAccounts');
      const accounts = result?.accounts?.account;
      
      if (!accounts) return [];
      
      // Ensure it's an array
      const accountArray = Array.isArray(accounts) ? accounts : [accounts];
      
      return accountArray.map(normalizeAccount);
    } catch (error) {
      console.error('Error fetching accounts:', error);
      throw error;
    }
  },

  /**
   * Get a specific account
   */
  async getAccount(accountNumber: string): Promise<Account | null> {
    try {
      const result = await soapRequest('getAccount', { accountNumber });
      return result?.account ? normalizeAccount(result.account) : null;
    } catch (error) {
      console.error('Error fetching account:', error);
      throw error;
    }
  },

  /**
   * Lock an account for exclusive access
   */
  async lockAccount(accountNumber: string, tellerId: string): Promise<OperationResult> {
    try {
      const result = await soapRequest('lockAccount', { accountNumber, tellerId });
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error locking account:', error);
      throw error;
    }
  },

  /**
   * Unlock an account
   */
  async unlockAccount(accountNumber: string, tellerId: string): Promise<OperationResult> {
    try {
      const result = await soapRequest('unlockAccount', { accountNumber, tellerId });
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error unlocking account:', error);
      throw error;
    }
  },

  /**
   * Perform a deposit
   */
  async deposit(
    accountNumber: string, 
    tellerId: string, 
    amount: number, 
    description?: string
  ): Promise<OperationResult> {
    try {
      const params: Record<string, string | number> = {
        accountNumber,
        tellerId,
        amount,
      };
      if (description) {
        params.description = description;
      }
      const result = await soapRequest('deposit', params);
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error making deposit:', error);
      throw error;
    }
  },

  /**
   * Perform a withdrawal
   */
  async withdraw(
    accountNumber: string, 
    tellerId: string, 
    amount: number, 
    description?: string
  ): Promise<OperationResult> {
    try {
      const params: Record<string, string | number> = {
        accountNumber,
        tellerId,
        amount,
      };
      if (description) {
        params.description = description;
      }
      const result = await soapRequest('withdraw', params);
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error making withdrawal:', error);
      throw error;
    }
  },

  /**
   * Perform a transfer
   */
  async transfer(
    fromAccountNumber: string,
    toAccountNumber: string,
    tellerId: string,
    amount: number,
    description?: string
  ): Promise<OperationResult> {
    try {
      const params: Record<string, string | number> = {
        fromAccountNumber,
        toAccountNumber,
        tellerId,
        amount,
      };
      if (description) {
        params.description = description;
      }
      const result = await soapRequest('transfer', params);
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error making transfer:', error);
      throw error;
    }
  },

  /**
   * Check if account is available
   */
  async isAccountAvailable(accountNumber: string): Promise<OperationResult> {
    try {
      const result = await soapRequest('isAccountAvailable', { accountNumber });
      return normalizeOperationResult(result);
    } catch (error) {
      console.error('Error checking account availability:', error);
      throw error;
    }
  },
};

/**
 * Normalize account data from SOAP response
 */
function normalizeAccount(data: any): Account {
  return {
    accountNumber: String(data.accountNumber || ''),
    ownerName: String(data.ownerName || ''),
    balance: parseFloat(data.balance) || 0,
    locked: data.locked === true || data.locked === 'true',
    lockedByTeller: data.lockedByTeller || null,
    lockTimestamp: parseInt(data.lockTimestamp) || 0,
    recentTransactions: normalizeTransactions(data.recentTransactions),
  };
}

/**
 * Normalize transactions array
 */
function normalizeTransactions(data: any): any[] {
  if (!data) return [];
  
  // Handle nested structure
  const transactions = data.transaction || data;
  if (!transactions) return [];
  
  const transArray = Array.isArray(transactions) ? transactions : [transactions];
  
  return transArray.map((t: any) => ({
    transactionId: String(t.transactionId || ''),
    type: String(t.type || 'INQUIRY'),
    amount: parseFloat(t.amount) || 0,
    timestamp: String(t.timestamp || ''),
    description: String(t.description || ''),
    performedByTeller: String(t.performedByTeller || ''),
    balanceAfter: parseFloat(t.balanceAfter) || 0,
    relatedAccountNumber: t.relatedAccountNumber || undefined,
  }));
}

/**
 * Normalize operation result from SOAP response
 */
function normalizeOperationResult(data: any): OperationResult {
  const result = data?.result || data;
  return {
    success: result.success === true || result.success === 'true',
    message: String(result.message || ''),
    transactionId: result.transactionId || undefined,
    account: result.account ? normalizeAccount(result.account) : undefined,
  };
}
