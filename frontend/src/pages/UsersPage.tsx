import { UserManagement } from "../features/admin/UserManagement";

interface UsersPageProps {
  currentUserId: string;
  onLogout: () => Promise<void>;
}

export function UsersPage({ currentUserId, onLogout }: UsersPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-900 sm:text-[30px]">
          Gestión de Usuarios y Accesos
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Control de acceso basado en roles (RBAC): Jefe de Proyecto (JP), Finanzas, PMO y Administrador.
        </p>
      </div>

      <UserManagement currentUserId={currentUserId} onLogout={onLogout} />
    </div>
  );
}
