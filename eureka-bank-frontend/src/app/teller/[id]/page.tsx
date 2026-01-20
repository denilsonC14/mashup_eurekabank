'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Account, WebSocketMessage } from '@/types/bank';
import { bankService } from '@/services/bankService';
import { wsService } from '@/services/websocketService';
import AccountCard from '@/components/AccountCard';
import TransactionForm from '@/components/TransactionForm';
import TransactionList from '@/components/TransactionList';
import { useToast, toast } from '@/components/Toast';

export default function TellerPage() {
  const params = useParams();
  const tellerNumber = params.id as string;
  const tellerId = `CAJERO-${tellerNumber}`;

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  
  // Use refs to track current values without causing re-renders
  const selectedAccountRef = useRef<Account | null>(null);
  const tellerIdRef = useRef(tellerId);
  const hasConnectedRef = useRef(false);
  
  const { ToastContainer } = useToast();

  // Keep refs in sync
  useEffect(() => {
    selectedAccountRef.current = selectedAccount;
  }, [selectedAccount]);

  useEffect(() => {
    tellerIdRef.current = tellerId;
  }, [tellerId]);

  // Load accounts from SOAP service - no dependencies that change
  const loadAccounts = useCallback(async () => {
    try {
      const data = await bankService.getAllAccounts();
      setAccounts(data);
      
      // Update selected account if it exists
      const currentSelected = selectedAccountRef.current;
      if (currentSelected) {
        const updated = data.find(a => a.accountNumber === currentSelected.accountNumber);
        if (updated) {
          setSelectedAccount(updated);
        }
      }
      
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Error loading accounts:', error);
      toast.error('Error al cargar las cuentas');
    } finally {
      setIsLoading(false);
    }
  }, []); // No dependencies - uses refs

  // Handle WebSocket messages - stable callback using refs
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    console.log('WebSocket message received:', message.type);
    
    switch (message.type) {
      case 'INITIAL_STATE':
        if (message.accounts) {
          setAccounts(message.accounts);
          setLastUpdate(new Date());
        }
        break;
        
      case 'LOCKED':
      case 'UNLOCKED':
      case 'TRANSACTION':
        if (message.account) {
          setAccounts(prev => prev.map(acc => 
            acc.accountNumber === message.account!.accountNumber 
              ? message.account! 
              : acc
          ));
          
          // Update selected account if it's the one that changed
          const currentSelected = selectedAccountRef.current;
          if (currentSelected?.accountNumber === message.account.accountNumber) {
            setSelectedAccount(message.account);
          }
          
          setLastUpdate(new Date());
          
          // Show notification for other teller's actions
          const currentTellerId = tellerIdRef.current;
          if (message.account.lockedByTeller && message.account.lockedByTeller !== currentTellerId) {
            if (message.type === 'LOCKED') {
              toast.warning(`Cuenta #${message.account.accountNumber} bloqueada por ${message.account.lockedByTeller}`);
            } else if (message.type === 'UNLOCKED') {
              toast.info(`Cuenta #${message.account.accountNumber} liberada`);
            }
          }
        }
        break;
        
      case 'registered':
        // Only show once per session
        if (!hasConnectedRef.current) {
          hasConnectedRef.current = true;
          toast.success('Conectado al sistema en tiempo real');
        }
        break;
    }
  }, []); // No dependencies - uses refs and stable toast

  // Initialize WebSocket and load data - only once
  useEffect(() => {
    loadAccounts();

    wsService.connect(tellerId)
      .then(() => {
        setIsConnected(true);
      })
      .catch((error) => {
        console.error('WebSocket connection error:', error);
        toast.warning('Conexión en tiempo real no disponible');
      });

    const unsubscribe = wsService.subscribe(handleWebSocketMessage);

    // Ping every 30 seconds to keep connection alive
    const pingInterval = setInterval(() => {
      if (wsService.isConnected()) {
        wsService.ping();
      }
    }, 30000);

    // Cleanup on unmount
    return () => {
      unsubscribe();
      clearInterval(pingInterval);
    };
  }, [tellerId, loadAccounts, handleWebSocketMessage]);

  const handleSelectAccount = (account: Account) => {
    setSelectedAccount(account);
  };

  const handleOperationSuccess = useCallback((message: string) => {
    toast.success(message);
    loadAccounts();
  }, [loadAccounts]);

  const handleOperationError = useCallback((message: string) => {
    toast.error(message);
  }, []);

  const handleOperationComplete = useCallback(() => {
    setSelectedAccount(null);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center text-white">
          <div className="spinner mx-auto mb-4" style={{ width: 48, height: 48 }}></div>
          <p className="text-xl">Cargando sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link 
                href="/"
                className="text-bank-primary hover:text-bank-secondary transition-colors"
              >
                ← Volver
              </Link>
              <div className="text-3xl">🏦</div>
              <div>
                <h1 className="text-2xl font-bold text-bank-primary">
                  EUREKA BANK - Ventanilla {tellerNumber}
                </h1>
                <p className="text-gray-600">
                  ID: {tellerId}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {/* Connection Status */}
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
                isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                {isConnected ? 'Conectado' : 'Desconectado'}
              </div>
              
              {/* Last Update */}
              {lastUpdate && (
                <div className="text-sm text-gray-500">
                  Última actualización: {lastUpdate.toLocaleTimeString('es-MX')}
                </div>
              )}
              
              {/* Refresh Button */}
              <button
                onClick={() => loadAccounts()}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                🔄 Actualizar
              </button>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Accounts List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-4 mb-4">
              <h2 className="text-xl font-bold text-bank-primary mb-4">
                📊 Cuentas Bancarias
              </h2>
              <div className="space-y-4">
                {accounts.map((account) => (
                  <AccountCard
                    key={account.accountNumber}
                    account={account}
                    tellerId={tellerId}
                    onSelect={handleSelectAccount}
                    isSelected={selectedAccount?.accountNumber === account.accountNumber}
                  />
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="bg-white rounded-xl shadow-lg p-4">
              <h3 className="font-bold text-gray-700 mb-3">Leyenda</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-green-500"></div>
                  <span>Disponible</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-500"></div>
                  <span>Bloqueada (otro cajero)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-yellow-500"></div>
                  <span>En mi sesión</span>
                </div>
              </div>
            </div>
          </div>

          {/* Operations Panel */}
          <div className="lg:col-span-2">
            {selectedAccount ? (
              <>
                {/* Account Details */}
                <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-2xl font-bold text-bank-primary">
                        Cuenta #{selectedAccount.accountNumber}
                      </h2>
                      <p className="text-gray-600">{selectedAccount.ownerName}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-500">Saldo Disponible</div>
                      <div className="text-3xl font-bold text-bank-primary">
                        ${selectedAccount.balance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Transaction Form */}
                <TransactionForm
                  account={selectedAccount}
                  tellerId={tellerId}
                  allAccounts={accounts}
                  onSuccess={handleOperationSuccess}
                  onError={handleOperationError}
                  onComplete={handleOperationComplete}
                />

                {/* Transaction History */}
                <div className="mt-6">
                  <TransactionList 
                    transactions={selectedAccount.recentTransactions || []} 
                  />
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <div className="text-6xl mb-4">👆</div>
                <h2 className="text-2xl font-bold text-gray-600 mb-2">
                  Seleccione una cuenta
                </h2>
                <p className="text-gray-500">
                  Haga clic en una cuenta de la lista para ver detalles y realizar operaciones
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Toast Container */}
      <ToastContainer />
    </div>
  );
}
