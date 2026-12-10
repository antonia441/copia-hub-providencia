import Link from 'next/link';

interface AuthActionsProps {
  className?: string;
  showAdmin?: boolean;
}

export function AuthActions({ className = '', showAdmin = false }: AuthActionsProps) {
  return (
    <div className={`flex gap-3 ${className}`.trim()}>
      <Link href="/registro" className="btn w-full sm:w-auto">
        Crear cuenta
      </Link>
      <Link href="/login" className="btn btn-sec w-full sm:w-auto">
        Iniciar sesión
      </Link>
      {showAdmin && (
        <Link href="/login?admin=1" className="btn btn-sec w-full sm:w-auto">
          Administración
        </Link>
      )}
    </div>
  );
}
