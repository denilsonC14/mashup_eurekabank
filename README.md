# 🏦 EUREKA BANK - Sistema de Gestión Bancaria

Sistema mashup para gestión de transacciones bancarias con sincronización en tiempo real, implementando control de concurrencia y exclusión mutua.

## 📋 Descripción

Este proyecto implementa un sistema bancario que permite:
- **Múltiples ventanillas (cajeros)** operando simultáneamente
- **Bloqueo automático de cuentas** durante transacciones
- **Sincronización en tiempo real** via WebSocket
- **Exclusión mutua** garantizando integridad de datos
- **Operaciones paralelas** en cuentas diferentes

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js)                        │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐               │
│  │Cajero 1 │ │Cajero 2 │ │Cajero 3 │ │Cajero 4 │               │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘               │
│       │           │           │           │                      │
│       └───────────┴─────┬─────┴───────────┘                      │
│                         │                                        │
│              ┌──────────┴──────────┐                            │
│              │   WebSocket Client  │                            │
│              └──────────┬──────────┘                            │
└─────────────────────────┼────────────────────────────────────────┘
                          │
                          ▼ HTTP/WS
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (Java + Jetty)                        │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                   SOAP Web Service                           ││
│  │  • lockAccount()    • deposit()      • transfer()           ││
│  │  • unlockAccount()  • withdraw()     • getAccountMovements()││
│  │  • getAllAccounts() • getAccount()   • isAccountAvailable() ││
│  └─────────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │                  WebSocket Endpoint                          ││
│  │  • Notificaciones en tiempo real                            ││
│  │  • Broadcast de cambios de estado                           ││
│  └─────────────────────────────────────────────────────────────┘│
│  ┌─────────────────────────────────────────────────────────────┐│
│  │               Account Repository (In-Memory)                 ││
│  │  • ReadWriteLock por cuenta                                 ││
│  │  • Control de concurrencia                                  ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

## 🚀 Requisitos

- **Java 17+** (JDK)
- **Maven 3.6+**
- **Node.js 18+**
- **npm o yarn**

## 📦 Instalación

### 1. Clonar/Descargar el proyecto

```bash
cd Prueba_practica
```

### 2. Instalar Backend (SOAP Service)

```bash
cd eureka-bank-soap
mvn clean install
```

### 3. Instalar Frontend (Next.js)

```bash
cd ../eureka-bank-frontend
npm install
```

## ▶️ Ejecución

### Opción 1: Ejecutar por separado

**Terminal 1 - Backend:**
```bash
cd eureka-bank-soap
mvn jetty:run
```
El servidor estará disponible en: `http://localhost:8080/eureka-bank`

**Terminal 2 - Frontend:**
```bash
cd eureka-bank-frontend
npm run dev
```
La aplicación estará disponible en: `http://localhost:3000`

### Opción 2: Usar scripts de inicio (Windows)

```bash
# Ejecutar desde la raíz del proyecto
start-backend.bat   # En una terminal
start-frontend.bat  # En otra terminal
```

## 🌐 URLs del Sistema

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| WSDL SOAP | http://localhost:8080/eureka-bank/services/BankService?wsdl |
| WebSocket | ws://localhost:8080/eureka-bank/ws/accounts |
| API REST | http://localhost:8080/eureka-bank/api/accounts |

## 🧪 Cuentas de Prueba

| Cuenta | Titular | Saldo Inicial |
|--------|---------|---------------|
| 1001 | Juan Pérez García | $5,000.00 |
| 1002 | María López Rodríguez | $7,500.50 |
| 1003 | Carlos Sánchez Martínez | $3,200.75 |
| 1004 | Ana Torres Vargas | $12,000.00 |
| 1005 | Roberto Méndez Luna | $850.25 |

## 📱 Uso del Sistema

### Vista Individual (Cajero)
1. Acceder a `http://localhost:3000`
2. Seleccionar una ventanilla (Cajero 1-4)
3. Seleccionar una cuenta disponible (verde)
4. Bloquear la cuenta para operar
5. Realizar la transacción deseada
6. Liberar la cuenta al terminar

### Vista Múltiple (Simulación)
1. Acceder a `http://localhost:3000`
2. Seleccionar "Vista Múltiple"
3. Observar cómo se sincronizan las 4 ventanillas
4. Bloquear cuentas desde diferentes cajeros
5. Ver cómo se actualizan en tiempo real

## 🔄 Escenarios de Concurrencia

### Escenario 1: Misma cuenta, múltiples cajeros
- Cajeros 1, 2 y 3 intentan operar sobre la cuenta 1001
- Solo uno puede bloquearla
- Los otros ven la cuenta en rojo (bloqueada)

### Escenario 2: Cuentas diferentes
- Cajero 1 opera sobre cuenta 1001
- Cajero 4 opera sobre cuenta 1002
- Ambos pueden trabajar en paralelo

## 🔐 Mecanismos de Concurrencia

1. **ReadWriteLock por cuenta**: Permite lecturas paralelas pero escrituras exclusivas
2. **Bloqueo explícito**: El cajero debe bloquear antes de operar
3. **Desbloqueo automático**: Al desconectarse un cajero, sus cuentas se liberan
4. **WebSocket broadcast**: Notificación instantánea a todos los clientes

## 📁 Estructura del Proyecto

```
Prueba_practica/
├── eureka-bank-soap/              # Backend Java
│   ├── pom.xml
│   └── src/main/java/com/eurekabank/
│       ├── model/                 # Entidades
│       ├── repository/            # Lógica de datos
│       ├── service/               # Servicio SOAP
│       ├── websocket/             # WebSocket endpoint
│       ├── servlet/               # API REST auxiliar
│       ├── filter/                # CORS filter
│       └── config/                # Configuración
│
├── eureka-bank-frontend/          # Frontend Next.js
│   ├── package.json
│   └── src/
│       ├── app/                   # Páginas
│       ├── components/            # Componentes React
│       ├── services/              # Cliente SOAP & WebSocket
│       └── types/                 # Tipos TypeScript
│
└── README.md
```

## 🛠️ Tecnologías Utilizadas

### Backend
- Java 17
- JAX-WS (SOAP)
- Jakarta WebSocket
- Jetty Server
- GSON

### Frontend
- Next.js 14
- React 18
- TypeScript
- Tailwind CSS
- WebSocket API

## 📝 Operaciones SOAP

### lockAccount
```xml
<soap:lockAccount>
    <accountNumber>1001</accountNumber>
    <tellerId>CAJERO-1</tellerId>
</soap:lockAccount>
```

### deposit
```xml
<soap:deposit>
    <accountNumber>1001</accountNumber>
    <tellerId>CAJERO-1</tellerId>
    <amount>500.00</amount>
    <description>Depósito en efectivo</description>
</soap:deposit>
```

### transfer
```xml
<soap:transfer>
    <fromAccountNumber>1001</fromAccountNumber>
    <toAccountNumber>1002</toAccountNumber>
    <tellerId>CAJERO-1</tellerId>
    <amount>100.00</amount>
    <description>Transferencia entre cuentas</description>
</soap:transfer>
```

## 🎨 Estados de Cuenta (UI)

| Estado | Color | Significado |
|--------|-------|-------------|
| 🟢 Verde | Disponible | Cuenta libre para operar |
| 🔴 Rojo | Bloqueada | Otro cajero está operando |
| 🟡 Amarillo | En uso | Cuenta bloqueada por ti |

## 👨‍💻 Autor

Proyecto desarrollado para la materia de Arquitectura de Software - 2026

## 📄 Licencia

Este proyecto es de uso académico.
