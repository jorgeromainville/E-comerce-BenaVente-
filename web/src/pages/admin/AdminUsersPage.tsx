import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader';
import { AdminPagination } from '../../components/admin/AdminPagination';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import { EmptyState } from '../../components/admin/EmptyState';
import { TableShell, TD_CLASS, TH_CLASS, TR_CLASS } from '../../components/admin/TableShell';
import { UserFormDialog } from '../../components/admin/UserFormDialog';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select, controlClasses } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { LoadingBlock } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import { deactivateUser, errorMessage, getUsers, updateUser } from '../../lib/api';
import type { AdminUser, Paginated, Role } from '../../lib/types';
import { ROLE_LABELS, formatDateTime, isStaffRole, roleLabel } from '../../logic/order.ts';

const PAGE_SIZE = 10;
const ROLES: Role[] = ['ADMIN', 'CASHIER', 'WAREHOUSE', 'CUSTOMER'];

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const role = searchParams.get('rol') ?? '';
  const estado = searchParams.get('estado') ?? '';
  const rawPage = Number.parseInt(searchParams.get('pagina') ?? '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchText, setSearchText] = useState(query);
  const [data, setData] = useState<Paginated<AdminUser> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [userToDeactivate, setUserToDeactivate] = useState<AdminUser | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useSeo({
    title: 'Panel · Usuarios',
    description: 'Cuentas y roles del equipo y clientes de BenaVente.',
    path: '/admin/usuarios',
    noindex: true,
  });

  useEffect(() => {
    setSearchText(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getUsers({
      page,
      limit: PAGE_SIZE,
      search: query || undefined,
      role: role || undefined,
      isActive: estado === 'activo' ? true : estado === 'inactivo' ? false : undefined,
    })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (!active) return;
        setData(null);
        setError(errorMessage(err, 'No pudimos cargar los usuarios. Inténtalo otra vez.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, query, role, estado, reloadKey]);

  function patchParams(patch: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    if (!data) return;
    if (page > 1 && data.meta.totalPages >= 1 && page > data.meta.totalPages) {
      patchParams({ pagina: data.meta.totalPages === 1 ? '' : String(data.meta.totalPages) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    patchParams({ q: searchText.trim(), pagina: '' });
  }

  function clearFilters() {
    setSearchText('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  async function handleDeactivate() {
    if (!userToDeactivate) return;
    setBusyId(userToDeactivate.id);
    try {
      await deactivateUser(userToDeactivate.id);
      toast.success(`Desactivamos la cuenta de ${userToDeactivate.fullName}.`);
      setUserToDeactivate(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos desactivar el usuario. Inténtalo otra vez.'));
    } finally {
      setBusyId(null);
    }
  }

  async function handleReactivate(target: AdminUser) {
    setBusyId(target.id);
    try {
      await updateUser(target.id, { isActive: true });
      toast.success(`Reactivamos la cuenta de ${target.fullName}.`);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos reactivar el usuario. Inténtalo otra vez.'));
    } finally {
      setBusyId(null);
    }
  }

  const hasFilters = Boolean(query || role || estado);
  const items = data?.items ?? [];
  const isSelf = (target: AdminUser) => currentUser?.id === target.id;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Usuarios"
        description="Gestiona las cuentas del equipo y de clientes. Cada rol define qué secciones del panel puede usar."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditingUser(null);
              setFormOpen(true);
            }}
          >
            <Icon name="plus" size={16} />
            Nuevo usuario
          </Button>
        }
      />

      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_11rem_11rem_auto]"
        role="search"
        aria-label="Filtrar usuarios"
      >
        <div className="relative">
          <label htmlFor="users-search" className="sr-only">
            Buscar usuarios
          </label>
          <Icon
            name="search"
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-tinta/45"
          />
          <input
            id="users-search"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Nombre o correo…"
            className={`${controlClasses} pl-10`}
            autoComplete="off"
          />
        </div>

        <div>
          <label htmlFor="users-role" className="sr-only">
            Rol
          </label>
          <Select
            id="users-role"
            value={role}
            onChange={(event) => patchParams({ rol: event.target.value, pagina: '' })}
          >
            <option value="">Todos los roles</option>
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {ROLE_LABELS[value]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="users-status" className="sr-only">
            Estado
          </label>
          <Select
            id="users-status"
            value={estado}
            onChange={(event) => patchParams({ estado: event.target.value, pagina: '' })}
          >
            <option value="">Todos los estados</option>
            <option value="activo">Activos</option>
            <option value="inactivo">Inactivos</option>
          </Select>
        </div>

        <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-1">
          <Button type="submit" size="md" className="flex-1 xl:flex-none">
            Buscar
          </Button>
          {hasFilters ? (
            <Button variant="ghost" size="md" onClick={clearFilters}>
              Limpiar
            </Button>
          ) : null}
        </div>
      </form>

      {loading && !data ? (
        <div className="rounded-[1.25rem] border border-tinta/10 bg-[#fffdf8]">
          <LoadingBlock label="Cargando usuarios…" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[1.25rem] border border-red-200 bg-red-50 p-5 text-sm text-red-800"
        >
          <p className="flex items-start gap-2">
            <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
            {error}
          </p>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Reintentar
          </Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="users"
          title="No hay usuarios con estos filtros"
          description={
            hasFilters
              ? 'Prueba con otro término de búsqueda, rol o estado.'
              : 'Crea la primera cuenta del equipo o de un cliente.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setEditingUser(null);
                  setFormOpen(true);
                }}
              >
                <Icon name="plus" size={16} />
                Nuevo usuario
              </Button>
            )
          }
        />
      ) : (
        <div className={`flex flex-col gap-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <TableShell label="Usuarios de la tienda" minWidth="min-w-[920px]">
            <thead>
              <tr>
                <th className={TH_CLASS}>Usuario</th>
                <th className={TH_CLASS}>Teléfono</th>
                <th className={TH_CLASS}>Rol</th>
                <th className={TH_CLASS}>Estado</th>
                <th className={TH_CLASS}>Último acceso</th>
                <th className={TH_CLASS}>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((account) => {
                const self = isSelf(account);
                const staff = isStaffRole(account.role);
                const busy = busyId === account.id;
                return (
                  <tr key={account.id} className={TR_CLASS}>
                    <td className={TD_CLASS}>
                      <p className="flex flex-wrap items-center gap-1.5 font-semibold text-tinta">
                        {account.fullName}
                        {self ? <Badge tone="info">Tú</Badge> : null}
                      </p>
                      <p className="text-xs text-tinta/55">{account.email}</p>
                    </td>
                    <td className={`${TD_CLASS} text-xs whitespace-nowrap text-tinta/75`}>
                      {account.phone ?? '—'}
                    </td>
                    <td className={TD_CLASS}>
                      <Badge tone={staff ? (account.role === 'ADMIN' ? 'cobalto' : 'info') : 'neutral'}>
                        {roleLabel(account.role)}
                      </Badge>
                    </td>
                    <td className={TD_CLASS}>
                      {account.isActive ? (
                        <Badge tone="success">Activo</Badge>
                      ) : (
                        <Badge tone="neutral">Inactivo</Badge>
                      )}
                    </td>
                    <td className={`${TD_CLASS} text-xs whitespace-nowrap text-tinta/70`}>
                      {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : 'Nunca'}
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingUser(account);
                            setFormOpen(true);
                          }}
                        >
                          <Icon name="edit" size={14} />
                          Editar
                        </Button>
                        {account.isActive ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-700 hover:bg-red-50"
                            disabled={self || busy}
                            title={self ? 'No puedes desactivar tu propia cuenta.' : undefined}
                            onClick={() => setUserToDeactivate(account)}
                          >
                            Desactivar
                          </Button>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={busy}
                            onClick={() => void handleReactivate(account)}
                          >
                            Reactivar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </TableShell>

          {data ? (
            <AdminPagination
              meta={data.meta}
              disabled={loading}
              onPage={(nextPage) => patchParams({ pagina: nextPage <= 1 ? '' : String(nextPage) })}
            />
          ) : null}
        </div>
      )}

      <UserFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        user={editingUser}
        onSaved={() => setReloadKey((key) => key + 1)}
      />

      <ConfirmDialog
        open={userToDeactivate !== null}
        onClose={() => {
          if (!busyId) setUserToDeactivate(null);
        }}
        onConfirm={() => void handleDeactivate()}
        title="Desactivar usuario"
        description={
          userToDeactivate
            ? `${userToDeactivate.fullName} (${userToDeactivate.email}) ya no podrá iniciar sesión. Su historial de pedidos y ventas se conserva.`
            : undefined
        }
        confirmLabel="Desactivar"
        tone="danger"
        loading={busyId !== null}
      />
    </div>
  );
}
