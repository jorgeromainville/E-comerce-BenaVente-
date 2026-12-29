import { useCallback, useEffect, useState } from 'react';
import { AddressForm } from '../../components/account/AddressForm';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Icon } from '../../components/ui/Icon';
import { Skeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { useSeo } from '../../hooks/useSeo';
import {
  createAddress,
  deleteAddress,
  errorMessage,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from '../../lib/api';
import type { Address, AddressPayload } from '../../lib/types';
import { formatAddressLine } from '../../logic/order.ts';

type FormMode = { kind: 'create' } | { kind: 'edit'; address: Address } | null;

export function AddressesPage() {
  const toast = useToast();

  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formMode, setFormMode] = useState<FormMode>(null);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [defaultBusyId, setDefaultBusyId] = useState<string | null>(null);

  useSeo({
    title: 'Mis direcciones',
    description: 'Administra tus direcciones de entrega en BenaVente.',
    path: '/cuenta/direcciones',
    noindex: true,
  });

  const loadAddresses = useCallback(async () => {
    setError(null);
    try {
      const list = await getAddresses();
      setAddresses(list);
    } catch (err) {
      setAddresses(null);
      setError(errorMessage(err, 'No pudimos cargar tus direcciones. Revisa tu conexión e inténtalo otra vez.'));
    }
  }, []);

  useEffect(() => {
    setAddresses(null);
    void loadAddresses();
  }, [loadAddresses, reloadKey]);

  // Mantiene el orden: predeterminada primero, luego el resto.
  function sortAddresses(list: Address[]): Address[] {
    return [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  }

  async function handleCreate(payload: AddressPayload) {
    const created = await createAddress(payload);
    setAddresses((current) =>
      sortAddresses([
        created,
        ...(current ?? []).map((address) =>
          created.isDefault ? { ...address, isDefault: false } : address,
        ),
      ]),
    );
    setFormMode(null);
    toast.success('Dirección guardada.');
  }

  async function handleUpdate(id: string, payload: AddressPayload) {
    const updated = await updateAddress(id, payload);
    setAddresses((current) =>
      sortAddresses(
        (current ?? []).map((address) => {
          if (address.id === id) return updated;
          return updated.isDefault ? { ...address, isDefault: false } : address;
        }),
      ),
    );
    setFormMode(null);
    toast.success('Actualizamos tu dirección.');
  }

  async function handleSetDefault(address: Address) {
    setDefaultBusyId(address.id);
    try {
      const updated = await setDefaultAddress(address.id);
      setAddresses((current) =>
        sortAddresses(
          (current ?? []).map((item) =>
            item.id === updated.id
              ? updated
              : { ...item, isDefault: false },
          ),
        ),
      );
      toast.success(`“${address.label || 'Dirección'}” es ahora tu dirección predeterminada.`);
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos marcar la dirección como predeterminada.'));
    } finally {
      setDefaultBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAddress(deleteTarget.id);
      setAddresses((current) =>
        sortAddresses((current ?? []).filter((address) => address.id !== deleteTarget.id)),
      );
      const removedLabel = deleteTarget.label || 'la dirección';
      setDeleteTarget(null);
      toast.success(`Eliminamos ${removedLabel}.`);
      // Recargamos para conocer si otra dirección pasó a ser predeterminada.
      void loadAddresses();
    } catch (err) {
      setDeleteError(errorMessage(err, 'No pudimos eliminar la dirección. Inténtalo otra vez.'));
    } finally {
      setDeleting(false);
    }
  }

  const count = addresses?.length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Entregas</p>
          <h2 className="mt-1 font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] text-tinta sm:text-3xl">
            Mis direcciones
          </h2>
          <p className="mt-1.5 text-sm text-tinta/65">
            {addresses === null
              ? 'Cargando tus direcciones…'
              : count === 0
                ? 'Guarda tus direcciones para agilizar tus compras.'
                : `${count} ${count === 1 ? 'dirección guardada' : 'direcciones guardadas'}`}
          </p>
        </div>
        <Button onClick={() => setFormMode({ kind: 'create' })} className="self-start sm:self-auto">
          <Icon name="plus" size={16} />
          Agregar dirección
        </Button>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-4 rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700">
            <Icon name="alert" size={22} />
          </span>
          <p className="max-w-md text-sm leading-relaxed text-tinta/75">{error}</p>
          <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            <Icon name="refresh" size={16} />
            Reintentar
          </Button>
        </div>
      ) : addresses === null ? (
        <div className="grid gap-3.5 sm:grid-cols-2" role="status" aria-label="Cargando direcciones">
          <Skeleton className="h-44 rounded-[1.5rem]" />
          <Skeleton className="h-44 rounded-[1.5rem]" />
        </div>
      ) : count === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] border border-dashed border-tinta/20 bg-[#fffdf8] px-6 py-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
            <Icon name="mapPin" size={24} />
          </span>
          <p className="font-display text-xl font-bold text-tinta">Aún no tienes direcciones.</p>
          <p className="max-w-md text-sm leading-relaxed text-tinta/65">
            Agrega una dirección para recibir tus pedidos a domicilio. También puedes elegir
            recojo en tienda al momento de pagar.
          </p>
          <Button className="mt-2" onClick={() => setFormMode({ kind: 'create' })}>
            <Icon name="plus" size={16} />
            Agregar mi primera dirección
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2">
          {addresses.map((address) => {
            const busyDefault = defaultBusyId === address.id;
            return (
              <li key={address.id}>
                <article className="flex h-full flex-col rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-cobalto/10 text-cobalto">
                      <Icon name="mapPin" size={17} />
                    </span>
                    <h3 className="font-display text-lg font-bold tracking-tight text-tinta">
                      {address.label || 'Dirección'}
                    </h3>
                    {address.isDefault ? <Badge tone="info">Predeterminada</Badge> : null}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-tinta/80">
                    {[
                      address.line1,
                      address.line2,
                      address.district,
                      address.city,
                      address.region,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  {address.reference ? (
                    <p className="mt-1 text-xs text-tinta/55">Ref: {address.reference}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-tinta/60">
                    {address.recipientName} · {address.phone}
                  </p>
                  <span className="sr-only">{formatAddressLine(address)}</span>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-tinta/8 pt-4">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setFormMode({ kind: 'edit', address })}
                    >
                      Editar
                    </Button>
                    {!address.isDefault ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busyDefault}
                        onClick={() => void handleSetDefault(address)}
                      >
                        Hacer predeterminada
                      </Button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(address);
                      }}
                      className="ml-auto inline-flex size-9 items-center justify-center rounded-full text-tinta/55 transition-colors hover:bg-red-50 hover:text-red-700"
                      aria-label={`Eliminar dirección ${address.label || address.line1}`}
                      title="Eliminar dirección"
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={formMode !== null}
        onClose={() => setFormMode(null)}
        title={formMode?.kind === 'edit' ? 'Editar dirección' : 'Agregar dirección'}
        description={
          formMode?.kind === 'edit'
            ? 'Actualiza los datos de tu dirección de entrega.'
            : 'La usaremos para entregar tus pedidos a domicilio.'
        }
        size="lg"
      >
        {formMode?.kind === 'edit' ? (
          <AddressForm
            key={formMode.address.id}
            initial={formMode.address}
            onSubmit={(payload) => handleUpdate(formMode.address.id, payload)}
            onCancel={() => setFormMode(null)}
            submitLabel="Guardar cambios"
            idPrefix="edit-address"
          />
        ) : formMode?.kind === 'create' ? (
          <AddressForm
            key="new-address"
            onSubmit={handleCreate}
            onCancel={() => setFormMode(null)}
            submitLabel="Guardar dirección"
            idPrefix="new-address"
          />
        ) : null}
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="¿Eliminar esta dirección?"
        description={`“${deleteTarget?.label || deleteTarget?.line1 || 'Dirección'}” se borrará de tu cuenta. Los pedidos ya realizados conservan su dirección de entrega.`}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} loading={deleting}>
              Sí, eliminar
            </Button>
          </>
        }
      >
        {deleteError ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {deleteError}
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-tinta/70">
            Si era tu dirección predeterminada, elegiremos otra de tus direcciones guardadas.
          </p>
        )}
      </Dialog>
    </div>
  );
}
