'use client';

import { Transaction } from '@/types/bank';

interface TransactionListProps {
  transactions: Transaction[];
}

export default function TransactionList({ transactions }: TransactionListProps) {
  const getTypeStyle = (type: string) => {
    switch (type) {
      case 'DEPOSIT':
        return { class: 'tx-deposit', icon: '💰', label: 'Depósito' };
      case 'WITHDRAWAL':
        return { class: 'tx-withdrawal', icon: '💸', label: 'Retiro' };
      case 'TRANSFER_IN':
        return { class: 'tx-transfer-in', icon: '📥', label: 'Transferencia recibida' };
      case 'TRANSFER_OUT':
        return { class: 'tx-transfer-out', icon: '📤', label: 'Transferencia enviada' };
      case 'INQUIRY':
        return { class: 'text-gray-600', icon: '📋', label: 'Consulta' };
      default:
        return { class: 'text-gray-600', icon: '📄', label: type };
    }
  };

  const formatDate = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  const isPositiveAmount = (type: string) => {
    return type === 'DEPOSIT' || type === 'TRANSFER_IN';
  };

  if (!transactions || transactions.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-bank-primary mb-4">
          📋 Movimientos Recientes
        </h3>
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">📭</div>
          <p>No hay movimientos registrados</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold text-bank-primary mb-4">
        📋 Movimientos Recientes
      </h3>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {transactions.map((tx) => {
          const style = getTypeStyle(tx.type);
          const isPositive = isPositiveAmount(tx.type);

          return (
            <div
              key={tx.transactionId}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="text-2xl">{style.icon}</div>
                <div>
                  <div className="font-medium text-gray-800">{style.label}</div>
                  <div className="text-sm text-gray-500">
                    {tx.description}
                    {tx.relatedAccountNumber && (
                      <span className="ml-2 text-blue-600">
                        → #{tx.relatedAccountNumber}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatDate(tx.timestamp)} • Cajero: {tx.performedByTeller}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className={`text-lg font-bold ${style.class}`}>
                  {isPositive ? '+' : '-'}$
                  {tx.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-gray-500">
                  Saldo: ${tx.balanceAfter.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
