import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Eureka Bank - Sistema de Ventanillas',
  description: 'Sistema de gestión bancaria con sincronización en tiempo real',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
