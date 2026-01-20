'use client';

import { useState } from 'react';
import { Account, OperationType } from '@/types/bank';
import { bankService } from '@/services/bankService';

interface TransactionFormProps {
  account: Account;
  tellerId: string;
  allAccounts: Account[];
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onComplete: () => void;
}

export default function TransactionForm({
  account,
  tellerId,
  allAccounts,
  onSuccess,
  onError,
  onComplete,
}: TransactionFormProps) {
  const [operationType, setOperationType] = useState<OperationType>('inquiry');
  const [amount, setAmount] = useState<string>('');
  const [toAccount, setToAccount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const isLockedByMe = account.locked && account.lockedByTeller === tellerId;

  const handleLockAccount = async () => {
    setIsLoading(true);
    try {
      const result = await bankService.lockAccount(account.accountNumber, tellerId);
      if (result.success) {
        onSuccess('Cuenta bloqueada exitosamente');
      } else {
        onError(result.message);
      }
    } catch (error) {
      onError('Error al bloquear la cuenta');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnlockAccount = async () => {
    setIsLoading(true);
    try {
      const result = await bankService.unlockAccount(account.accountNumber, tellerId);
      if (result.success) {
        onSuccess('Cuenta liberada exitosamente');
        onComplete();
      } else {
        onError(result.message);
      }
    } catch (error) {
      onError('Error al liberar la cuenta');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isLockedByMe) {
      onError('Debe bloquear la cuenta primero');
      return;
    }

    const amountNum = parseFloat(amount);
    if (operationType !== 'inquiry' && (!amountNum || amountNum <= 0)) {
      onError('Ingrese un monto válido');
      return;
    }

    if (operationType === 'transfer' && !toAccount) {
      onError('Seleccione una cuenta destino');
      return;
    }

    setIsLoading(true);
    try {
      let result;
      
      switch (operationType) {
        case 'deposit':
          result = await bankService.deposit(
            account.accountNumber,
            tellerId,
            amountNum,
            description || undefined
          );
          break;
        case 'withdraw':
          result = await bankService.withdraw(
            account.accountNumber,
            tellerId,
            amountNum,
            description || undefined
          );
          break;
        case 'transfer':
          result = await bankService.transfer(
            account.accountNumber,
            toAccount,
            tellerId,
            amountNum,
            description || undefined
          );
          break;
        case 'inquiry':
          // Just show current state
          result = { success: true, message: 'Consulta realizada' };
          break;
      }

      if (result.success) {
        onSuccess(result.message);
        setAmount('');
        setDescription('');
        setToAccount('');
      } else {
        onError(result.message);
      }
    } catch (error) {
      onError('Error al procesar la operación');
    } finally {
      setIsLoading(false);
    }
  };

  const otherAccounts = allAccounts.filter(a => a.accountNumber !== account.accountNumber);

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold text-bank-primary mb-4">
        Operaciones - Cuenta #{account.accountNumber}
      </h3>

      {/* Lock/Unlock Controls */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-medium">Estado: </span>
            {isLockedByMe ? (
              <span className="text-yellow-600 font-semibold">🔒 Bloqueada por ti</span>
            ) : account.locked ? (
              <span className="text-red-600 font-semibold">🔴 Bloqueada por {account.lockedByTeller}</span>
            ) : (
              <span className="text-green-600 font-semibold">🟢 Disponible</span>
            )}
          </div>
          {!account.locked && (
            <button
              onClick={handleLockAccount}
              disabled={isLoading}
              className="btn-primary"
            >
              {isLoading ? <span className="spinner inline-block"></span> : '🔒 Bloquear Cuenta'}
            </button>
          )}
          {isLockedByMe && (
            <button
              onClick={handleUnlockAccount}
              disabled={isLoading}
              className="btn-success"
            >
              {isLoading ? <span className="spinner inline-block"></span> : '🔓 Liberar Cuenta'}
            </button>
          )}
        </div>
      </div>

      {/* Transaction Form */}
      <form onSubmit={handleSubmit}>
        {/* Operation Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tipo de Operación
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { value: 'inquiry', label: '📋 Consulta', icon: '📋' },
              { value: 'deposit', label: '💰 Depósito', icon: '💰' },
              { value: 'withdraw', label: '💸 Retiro', icon: '💸' },
              { value: 'transfer', label: '🔄 Transferencia', icon: '🔄' },
            ].map((op) => (
              <button
                key={op.value}
                type="button"
                onClick={() => setOperationType(op.value as OperationType)}
                disabled={!isLockedByMe}
                className={`
                  p-3 rounded-lg border-2 font-medium transition-all
                  ${operationType === op.value
                    ? 'border-bank-primary bg-blue-50 text-bank-primary'
                    : 'border-gray-200 hover:border-gray-300'
                  }
                  ${!isLockedByMe ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                {op.label}
              </button>
            ))}
          </div>
        </div>

        {/* Amount (for deposit, withdraw, transfer) */}
        {operationType !== 'inquiry' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Monto ($)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={!isLockedByMe}
              className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-bank-primary focus:outline-none"
              placeholder="0.00"
            />
          </div>
        )}

        {/* To Account (for transfer) */}
        {operationType === 'transfer' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cuenta Destino
            </label>
            <select
              value={toAccount}
              onChange={(e) => setToAccount(e.target.value)}
              disabled={!isLockedByMe}
              className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-bank-primary focus:outline-none"
            >
              <option value="">Seleccionar cuenta...</option>
              {otherAccounts.map((acc) => (
                <option key={acc.accountNumber} value={acc.accountNumber}>
                  #{acc.accountNumber} - {acc.ownerName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Description */}
        {operationType !== 'inquiry' && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descripción (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!isLockedByMe}
              className="w-full p-3 border-2 border-gray-200 rounded-lg focus:border-bank-primary focus:outline-none"
              placeholder="Concepto de la operación..."
            />
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !isLockedByMe}
          className={`
            w-full py-4 rounded-lg font-bold text-lg transition-all
            ${isLockedByMe
              ? 'bg-gradient-to-r from-bank-primary to-bank-secondary text-white hover:shadow-lg'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }
          `}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="spinner"></span>
              Procesando...
            </span>
          ) : operationType === 'inquiry' ? (
            '📋 Ver Movimientos'
          ) : (
            '✅ Ejecutar Operación'
          )}
        </button>

        {!isLockedByMe && (
          <p className="text-center text-sm text-gray-500 mt-2">
            ⚠️ Bloquea la cuenta para realizar operaciones
          </p>
        )}
      </form>
    </div>
  );
}
