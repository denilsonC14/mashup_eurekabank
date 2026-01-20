'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Account, WebSocketMessage } from '@/types/bank';
import { bankService } from '@/services/bankService';
import { wsService } from '@/services/websocketService';
import AccountCard from '@/components/AccountCard';
import { useToast } from '@/components/Toast';

// Componente interno que usa useSearchParams
function MultiViewContent() {
  const searchParams = useSearchParams();
  const tellersParam = searchParams.get('tellers') || '1,2,3,4';
  const tellerNumbers = tellersParam.split(',').map(Number).filter(n => n >= 1 && n <= 4);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  
  const { success, error, ToastContainer } = useToast();

  // Load accounts
  const loadAccounts = useCallback(async () => {
    try {
      const data = await bankService.getAllAccounts();
      setAccounts(data);
    } catch (error) {
      console.error('Error loading accounts:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle WebSocket messages
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case 'INITIAL_STATE':
        if (message.accounts) {
          setAccounts(message.accounts);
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
        }
        break;
    }
  }, []);

  // Initialize
  useEffect(() => {
    loadAccounts();

    wsService.connect('MULTIVIEW-OBSERVER')
      .then(() => setIsConnected(true))
      .catch(console.error);

    const unsubscribe = wsService.subscribe(handleWebSocketMessage);

    return () => {
      unsubscribe();
    };
  }, [loadAccounts, handleWebSocketMessage]);

  const handleLockAccount = async (accountNumber: string, tellerId: string) => {
    try {
      const result = await bankService.lockAccount(accountNumber, tellerId);
      if (result.success) {
        success(`Cuenta bloqueada por ${tellerId}`);
        setSelectedAccounts(prev => ({ ...prev, [tellerId]: accountNumber }));
      } else {
        error(result.message);
      }
    } catch (err) {
      error('Error al bloquear cuenta');
    }
  };

  const handleUnlockAccount = async (accountNumber: string, tellerId: string) => {
    try {
      const result = await bankService.unlockAccount(accountNumber, tellerId);
      if (result.success) {
        success(`Cuenta liberada por ${tellerId}`);
        setSelectedAccounts(prev => {
          const newState = { ...prev };
          delete newState[tellerId];
          return newState;
        });
      } else {
        error(result.message);
      }
    } catch (err) {
      error('Error al liberar cuenta');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 48, height: 48 }}></div>
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  const gridCols = tellerNumbers.length === 2 ? 'md:grid-cols-2' : 
                   tellerNumbers.length === 3 ? 'md:grid-cols-3' : 
                   'md:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="text-bank-primary hover:text-bank-secondary">
                ← Volver
              </Link>
              <div className="text-3xl">🏦</div>
              <div>
                <h1 className="text-2xl font-bold text-bank-primary">
                  EUREKA BANK - Vista Múltiple
                </h1>
                <p className="text-gray-600">
                  Simulación de {tellerNumbers.length} ventanillas simultáneas
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
                isConnected ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                <div className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`}></div>
                {isConnected ? 'Tiempo Real Activo' : 'Desconectado'}
              </div>
              <button onClick={loadAccounts} className="btn-primary">
                🔄 Actualizar
              </button>
            </div>
          </div>
        </div>

        {/* Scenario Info */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <h3 className="font-bold text-yellow-800 mb-2">📌 Escenario de Concurrencia</h3>
          <p className="text-yellow-700 text-sm">
            Esta vista simula múltiples cajeros trabajando simultáneamente. 
            Cuando un cajero bloquea una cuenta, todas las demás ventanillas 
            la verán en rojo (bloqueada). Las operaciones sobre cuentas distintas 
            pueden ejecutarse en paralelo.
          </p>
        </div>

        {/* Teller Windows Grid */}
        <div className={`grid ${gridCols} gap-4`}>
          {tellerNumbers.map((num) => {
            const tellerId = `CAJERO-${num}`;
            const myLockedAccount = selectedAccounts[tellerId];

            return (
              <div key={num} className="teller-window">
                {/* Teller Header */}
                <div className="teller-header">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">👤</div>
                      <div>
                        <h2 className="text-xl font-bold">Cajero {num}</h2>
                        <p className="text-sm text-blue-200">Ventanilla {num}</p>
                      </div>
                    </div>
                    <Link 
                      href={`/teller/${num}`}
                      className="px-3 py-1 bg-white/20 rounded hover:bg-white/30 text-sm"
                    >
                      Abrir ↗
                    </Link>
                  </div>
                </div>

                {/* Accounts */}
                <div className="p-4 space-y-3">
                  {accounts.map((account) => {
                    const isLockedByMe = account.locked && account.lockedByTeller === tellerId;
                    const isLockedByOther = account.locked && account.lockedByTeller !== tellerId;
                    const isAvailable = !account.locked;

                    return (
                      <div
                        key={account.accountNumber}
                        className={`
                          p-3 rounded-lg border-2 transition-all
                          ${isLockedByOther ? 'border-red-500 bg-red-50 pulse-locked' : 
                            isLockedByMe ? 'border-yellow-500 bg-yellow-50' : 
                            'border-green-500 bg-green-50'}
                        `}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="font-bold text-gray-800">
                              #{account.accountNumber}
                            </div>
                            <div className="text-sm text-gray-600 truncate">
                              {account.ownerName}
                            </div>
                          </div>
                          <div className={`
                            px-2 py-1 rounded text-xs font-semibold
                            ${isLockedByOther ? 'bg-red-200 text-red-700' : 
                              isLockedByMe ? 'bg-yellow-200 text-yellow-700' : 
                              'bg-green-200 text-green-700'}
                          `}>
                            {isLockedByOther ? '🔴 BLOQUEADA' : 
                             isLockedByMe ? '🟡 EN USO' : 
                             '🟢 LIBRE'}
                          </div>
                        </div>

                        <div className="text-lg font-bold text-bank-primary mb-2">
                          ${account.balance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </div>

                        {isLockedByOther && (
                          <div className="text-xs text-red-600 mb-2">
                            En uso por: {account.lockedByTeller}
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex gap-2">
                          {isAvailable && (
                            <button
                              onClick={() => handleLockAccount(account.accountNumber, tellerId)}
                              className="flex-1 py-2 bg-bank-primary text-white text-sm rounded hover:bg-bank-secondary transition-colors"
                            >
                              🔒 Bloquear
                            </button>
                          )}
                          {isLockedByMe && (
                            <button
                              onClick={() => handleUnlockAccount(account.accountNumber, tellerId)}
                              className="flex-1 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                            >
                              🔓 Liberar
                            </button>
                          )}
                          {isLockedByOther && (
                            <button
                              disabled
                              className="flex-1 py-2 bg-gray-300 text-gray-500 text-sm rounded cursor-not-allowed"
                            >
                              ⛔ No disponible
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="bg-white rounded-xl shadow-lg p-4 mt-6">
          <div className="flex justify-center gap-8 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500"></div>
              <span className="text-gray-700">Cuenta Disponible</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500"></div>
              <span className="text-gray-700">Bloqueada por otro cajero</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-500"></div>
              <span className="text-gray-700">En uso por este cajero</span>
            </div>
          </div>
        </div>
      </div>

      <ToastContainer />
    </div>
  );
}

// Componente principal con Suspense
export default function MultiViewPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-center">
          <div className="spinner mx-auto mb-4" style={{ width: 48, height: 48 }}></div>
          <p>Cargando...</p>
        </div>
      </div>
    }>
      <MultiViewContent />
    </Suspense>
  );
}
