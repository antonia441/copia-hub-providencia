import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/Header';

export const metadata: Metadata = {
  title: 'Hub Providencia · Sistema de gestión de reservas',
  description:
    'Sistema de reservas y registro de uso del espacio de cowork de la Municipalidad de Providencia.',
};

const scriptTema = `try{var t=localStorage.getItem('hub-providencia-tema');if(t==='oscuro'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="contenedor flex-1 py-6">{children}</main>
        <footer className="border-t border-line py-4 text-center text-sm text-mute">
          Centro de Innovación Pública · Municipalidad de Providencia
        </footer>
      </body>
    </html>
  );
}
