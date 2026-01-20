'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function HomePage() {
  const [selectedTellers, setSelectedTellers] = useState<number[]>([1, 2, 3, 4]);

  const toggleTeller = (num: number) => {
    if (selectedTellers.includes(num)) {
      setSelectedTellers(selectedTellers.filter(t => t !== num));
    } else {
      setSelectedTellers([...selectedTellers, num].sort());
    }
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-8xl mb-4">🏦</div>
          <h1 className="text-5xl font-bold text-white mb-4">
            EUREKA BANK
          </h1>
          <p className="text-xl text-blue-200">
            Sistema de Gestión de Ventanillas con Sincronización en Tiempo Real
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-bank-primary mb-6 text-center">
            Seleccionar Modo de Visualización
          </h2>

          {/* Individual Teller Windows */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">
              Acceder a Ventanilla Individual:
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((num) => (
                <Link
                  key={num}
                  href={`/teller/${num}`}
                  className="block p-6 bg-gradient-to-br from-bank-primary to-bank-secondary 
                           text-white rounded-xl text-center hover:shadow-xl 
                           transform hover:-translate-y-1 transition-all duration-200"
                >
                  <div className="text-4xl mb-2">👤</div>
                  <div className="font-bold text-lg">Cajero {num}</div>
                  <div className="text-sm text-blue-200">Ventanilla {num}</div>
                </Link>
              ))}
            </div>
          </div>

          {/* Multi-view Section */}
          <div className="border-t pt-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">
              Vista Múltiple (Simulación de Concurrencia):
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-600 mb-3">
                Selecciona las ventanillas a visualizar simultáneamente:
              </p>
              <div className="flex gap-4 justify-center flex-wrap">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    onClick={() => toggleTeller(num)}
                    className={`px-6 py-3 rounded-lg font-semibold transition-all ${
                      selectedTellers.includes(num)
                        ? 'bg-bank-primary text-white'
                        : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                    }`}
                  >
                    Cajero {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-center">
              <Link
                href={`/multiview?tellers=${selectedTellers.join(',')}`}
                className={`inline-block px-8 py-4 rounded-xl font-bold text-lg transition-all ${
                  selectedTellers.length > 0
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-xl transform hover:-translate-y-1'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                🖥️ Abrir Vista Múltiple ({selectedTellers.length} ventanillas)
              </Link>
            </div>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/90 backdrop-blur rounded-xl p-6 text-center">
            <div className="text-4xl mb-3">🔒</div>
            <h3 className="font-bold text-bank-primary mb-2">Exclusión Mutua</h3>
            <p className="text-gray-600 text-sm">
              Solo un cajero puede operar sobre una cuenta a la vez
            </p>
          </div>
          <div className="bg-white/90 backdrop-blur rounded-xl p-6 text-center">
            <div className="text-4xl mb-3">⚡</div>
            <h3 className="font-bold text-bank-primary mb-2">Tiempo Real</h3>
            <p className="text-gray-600 text-sm">
              Actualizaciones instantáneas via WebSocket
            </p>
          </div>
          <div className="bg-white/90 backdrop-blur rounded-xl p-6 text-center">
            <div className="text-4xl mb-3">✅</div>
            <h3 className="font-bold text-bank-primary mb-2">Consistencia</h3>
            <p className="text-gray-600 text-sm">
              Integridad garantizada en todas las transacciones
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="bg-white/90 backdrop-blur rounded-xl p-6">
          <h3 className="font-bold text-bank-primary mb-4 text-center">
            Leyenda de Estados
          </h3>
          <div className="flex justify-center gap-8 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-green-500"></div>
              <span className="text-gray-700">Cuenta Disponible</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-red-500"></div>
              <span className="text-gray-700">Cuenta Bloqueada (otro cajero)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-yellow-500"></div>
              <span className="text-gray-700">Cuenta en uso (mi sesión)</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-blue-200">
          <p>Sistema SOAP + WebSocket + Next.js</p>
          <p className="text-sm mt-1">Arquitectura de Software - 2026</p>
        </div>
      </div>
    </div>
  );
}
