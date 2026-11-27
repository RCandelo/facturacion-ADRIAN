import { useEffect, useState, type FormEvent } from "react";
import { api, type ManagedUser } from "../../api";
import { appRoles, isAppRole, roleNames, type AppRole } from "../../auth/roles";

export function UserManagement({ currentUserId, onLogout }: {
  currentUserId: string;
  onLogout: () => Promise<void>;
}) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AppRole>("JP");
  const [resetUserId, setResetUserId] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refreshUsers() {
    setError("");
    try {
      setUsers(await api.getUsers());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los usuarios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshUsers();
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.createUser({ email, password, role });
      setEmail("");
      setPassword("");
      setRole("JP");
      setNotice("Usuario creado.");
      await refreshUsers();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "No se pudo crear el usuario.");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(user: ManagedUser, changes: { role?: AppRole; isActive?: boolean; password?: string }) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.updateUser(user.id, changes);
      setNotice("Usuario actualizado.");
      await refreshUsers();
      if (changes.password && user.id === currentUserId) await onLogout();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "No se pudo actualizar el usuario.");
    } finally {
      setSaving(false);
      setResetUserId("");
      setResetPassword("");
    }
  }

  function submitPasswordReset(event: FormEvent<HTMLFormElement>, user: ManagedUser) {
    event.preventDefault();
    void updateUser(user, { password: resetPassword });
  }

  return <section id="user-management" className="mt-6 rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] md:p-6">
    <div>
      <h2 className="text-[15px] font-semibold text-[#1c2938]">Administración de usuarios</h2>
      <p className="mt-1 text-xs text-slate-500">Crea cuentas, asigna roles y controla el acceso.</p>
    </div>

    <form onSubmit={createUser} className="mt-5 grid gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-[1.2fr_1.2fr_1fr_auto] md:items-end">
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-medium text-slate-600">Correo</span>
        <input type="email" autoComplete="off" required maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-invoice-500" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-medium text-slate-600">Contraseña inicial</span>
        <input type="password" autoComplete="new-password" required minLength={12} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-invoice-500" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[11px] font-medium text-slate-600">Rol</span>
        <select value={role} onChange={(event) => { if (isAppRole(event.target.value)) setRole(event.target.value); }} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-invoice-500">
          {appRoles.map((appRole) => <option key={appRole} value={appRole}>{roleNames[appRole]}</option>)}
        </select>
      </label>
      <button disabled={saving} className="rounded-lg bg-invoice-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-invoice-600 disabled:opacity-60">Crear usuario</button>
    </form>

    {error && <p role="alert" className="mt-4 rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
    {notice && <p role="status" className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}

    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left">
        <thead><tr className="border-b border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          <th className="py-3 pr-4">Correo</th><th className="py-3 pr-4">Rol</th><th className="py-3 pr-4">Acceso</th><th className="py-3 text-right">Acciones</th>
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {loading ? <tr><td colSpan={4} className="py-8 text-center text-xs text-slate-400">Cargando usuarios…</td></tr>
            : users.map((user) => {
              const isCurrentUser = user.id === currentUserId;
              return <tr key={user.id}>
                <td className="py-3 pr-4 text-xs font-medium text-slate-700">{user.email}{isCurrentUser && <span className="ml-2 text-[10px] text-slate-400">Tú</span>}</td>
                <td className="py-3 pr-4">
                  <select value={user.role} disabled={saving || isCurrentUser} onChange={(event) => { if (isAppRole(event.target.value)) void updateUser(user, { role: event.target.value }); }} aria-label={`Rol de ${user.email}`} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs disabled:bg-slate-50 disabled:text-slate-400">
                    {appRoles.map((appRole) => <option key={appRole} value={appRole}>{roleNames[appRole]}</option>)}
                  </select>
                </td>
                <td className="py-3 pr-4 text-xs text-slate-600">{user.isActive ? "Activo" : "Desactivado"}</td>
                <td className="py-3 text-right">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button disabled={saving || isCurrentUser} onClick={() => void updateUser(user, { isActive: !user.isActive })} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40">{user.isActive ? "Desactivar" : "Activar"}</button>
                    <button disabled={saving} onClick={() => { setResetUserId(resetUserId === user.id ? "" : user.id); setResetPassword(""); }} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-600 hover:bg-slate-50 disabled:opacity-40">Cambiar contraseña</button>
                  </div>
                  {resetUserId === user.id && <form onSubmit={(event) => submitPasswordReset(event, user)} className="mt-2 flex justify-end gap-2">
                    <input type="password" autoComplete="new-password" required minLength={12} maxLength={200} value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} aria-label={`Nueva contraseña para ${user.email}`} placeholder="Mínimo 12 caracteres" className="w-48 rounded-md border border-slate-200 px-2 py-1.5 text-xs" />
                    <button disabled={saving} className="rounded-md bg-invoice-500 px-2.5 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60">Guardar</button>
                  </form>}
                </td>
              </tr>;
            })}
          {!loading && users.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-xs text-slate-400">No hay usuarios registrados.</td></tr>}
        </tbody>
      </table>
    </div>
  </section>;
}
