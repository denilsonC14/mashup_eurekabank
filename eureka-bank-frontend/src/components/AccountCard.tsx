'use client';

import { Account } from '@/types/bank';

interface AccountCardProps {
  account: Account;
  tellerId: string;
  onSelect: (account: Account) => void;
  isSelected: boolean;
}

export default function AccountCard({ 
  account, 
  tellerId, 
  onSelect, 
  isSelected 
}: AccountCardProps) {
  const isLockedByMe = account.locked && account.lockedByTeller === tellerId;
  const isLockedByOther = account.locked && account.lockedByTeller !== tellerId;
  const isAvailable = !account.locked;

  const getStatusClass = () => {
    if (isLockedByOther) return 'account-locked pulse-locked';
    if (isLockedByMe) return 'account-locked-by-me';
    return 'account-available';
  };

  const getStatusText = () => {
    if (isLockedByOther) return `🔴 En uso por: ${account.lockedByTeller}`;
    if (isLockedByMe) return '🟡 En mi sesión';
    return '🟢 Disponible';
  };

  const getStatusIcon = () => {
    if (isLockedByOther) return '🔒';
    if (isLockedByMe) return '⏳';
    return '✅';
  };

  return (
    <div
      onClick={() => !isLockedByOther && onSelect(account)}
      className={`
        account-card p-4 rounded-xl cursor-pointer
        ${getStatusClass()}
        ${isSelected ? 'ring-4 ring-blue-400' : ''}
        ${isLockedByOther ? 'cursor-not-allowed opacity-75' : 'hover:shadow-lg'}
      `}
    >
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <div className="text-2xl font-bold text-gray-800">
            {getStatusIcon()} #{account.accountNumber}
          </div>
          <div className="text-sm text-gray-600">{account.ownerName}</div>
        </div>
        <div className={`
          px-3 py-1 rounded-full text-xs font-semibold
          ${isLockedByOther ? 'bg-red-100 text-red-700' : 
            isLockedByMe ? 'bg-yellow-100 text-yellow-700' : 
            'bg-green-100 text-green-700'}
        `}>
          {isAvailable ? 'LIBRE' : 'OCUPADA'}
        </div>
      </div>

      {/* Balance */}
      <div className="mb-3">
        <div className="text-sm text-gray-500">Saldo Disponible</div>
        <div className="text-2xl font-bold text-bank-primary">
          ${account.balance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
        </div>
      </div>

      {/* Status */}
      <div className={`
        text-sm font-medium p-2 rounded-lg text-center
        ${isLockedByOther ? 'bg-red-50 text-red-600' : 
          isLockedByMe ? 'bg-yellow-50 text-yellow-600' : 
          'bg-green-50 text-green-600'}
      `}>
        {getStatusText()}
      </div>

      {/* Last Transaction Preview */}
      {account.recentTransactions && account.recentTransactions.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="text-xs text-gray-500">Último movimiento:</div>
          <div className="text-sm text-gray-700 truncate">
            {account.recentTransactions[0].type}: $
            {account.recentTransactions[0].amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </div>
        </div>
      )}
    </div>
  );
}
