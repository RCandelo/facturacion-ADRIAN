import { useEffect, useState, type FormEvent } from "react";
import { ApiError, api } from "../api";
import App from "../App";
import type { AuthenticatedUser } from "./roles";

export default function AuthGate() {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void api.getCurrentUser()
      .then((authenticatedUser) => {
        if (active) setUser(authenticatedUser);
      })
      .catch((loadError: unknown) => {
        if (active && !(loadError instanceof ApiError && loadError.status === 401)) {
          setError(loadError instanceof Error ? loadError.message : "No se pudo validar la sesión.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      setUser(await api.login(email, password));
      setPassword("");
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  }

  async function logout() {
    await api.logout();
    setUser(null);
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">Cargando sesión…</main>;
  }

  if (user && user.roles.length === 0) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-slate-800">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-lg font-semibold">Acceso no asignado</h1>
        <p className="mt-2 text-sm text-slate-600">Tu cuenta no tiene un rol SGTF activo. Solicita acceso al administrador.</p>
        <button onClick={() => void logout()} className="mt-5 rounded-lg bg-invoice-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-invoice-600">Cerrar sesión</button>
      </section>
    </main>;
  }

  if (user) {
    return <App currentUser={user} onLogout={logout} />;
  }

  return <main className="grid min-h-screen place-items-center bg-slate-50 p-6 text-slate-900">
    <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-invoice-500 text-sm font-bold text-white">A+</div>
        <div><h1 className="text-lg font-semibold">SGTF</h1><p className="text-xs text-slate-500">Gestión financiera</p></div>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Correo electrónico</span>
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-invoice-500" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-slate-600">Contraseña</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-invoice-500" />
        </label>
        {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
        <button disabled={submitting} className="w-full rounded-lg bg-invoice-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-invoice-600 disabled:opacity-60">
          {submitting ? "Ingresando…" : "Iniciar sesión"}
        </button>
      </form>
      <p className="mt-5 text-center text-[11px] text-slate-400">Las cuentas son creadas por un administrador.</p>
    </section>
  </main>;
}
