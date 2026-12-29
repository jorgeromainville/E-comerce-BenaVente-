import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AddressForm } from '../components/account/AddressForm';
import { CartLineItem } from '../components/cart/CartLineItem';
import { CartSummary } from '../components/cart/CartSummary';
import { MockpayPanel } from '../components/order/MockpayPanel';
import { OrderSummaryCard } from '../components/order/OrderSummaryCard';
import { Badge } from '../components/ui/Badge';
import { Button, buttonStyles } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { Field, Input, Textarea } from '../components/ui/Field';
import { Icon } from '../components/ui/Icon';
import { LoadingBlock, Spinner } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { useSeo } from '../hooks/useSeo';
import { createAddress, createOrder, errorMessage, getAddresses } from '../lib/api';
import { createIdempotencyKey } from '../lib/session';
import type { Address, AddressPayload, Sale } from '../lib/types';
import { computeCartSummary, type DeliveryType } from '../logic/cart.ts';
import { formatCents, toCents } from '../logic/money.ts';
import { formatAddressLine, roleLabel } from '../logic/order.ts';
import {
  hasErrors,
  validateCheckoutForm,
  type FieldErrors,
} from '../logic/validation.ts';

interface CheckoutForm {
  deliveryType: DeliveryType;
  addressId: string;
  contactPhone: string;
  notes: string;
}

const INITIAL_FORM: CheckoutForm = {
  deliveryType: 'DELIVERY',
  addressId: '',
  contactPhone: '',
  notes: '',
};

export function CheckoutPage() {
  const { user, initializing, logout } = useAuth();
  const { items, loading: cartLoading, error: cartError, refresh: refreshCart } = useCart();
  const { settings, penPerUsd } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState<CheckoutForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Sale | null>(null);

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressesError, setAddressesError] = useState<string | null>(null);
  const [addressDialogOpen, setAddressDialogOpen] = useState(false);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const navigatedRef = useRef(false);
  const isCustomer = user?.role === 'CUSTOMER';

  useSeo({
    title: 'Checkout',
    description: 'Completa tu pedido en BenaVente: entrega, datos de contacto y pago de prueba con MockPay.',
    path: '/checkout',
    noindex: true,
  });

  const loadAddresses = useCallback(async () => {
    setAddressesLoading(true);
    setAddressesError(null);
    try {
      const list = await getAddresses();
      setAddresses(list);
      setForm((current) => ({
        ...current,
        addressId:
          current.addressId ||
          list.find((address) => address.isDefault)?.id ||
          list[0]?.id ||
          '',
      }));
    } catch (err) {
      setAddressesError(errorMessage(err, 'No pudimos cargar tus direcciones.'));
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isCustomer) {
      void loadAddresses();
    } else {
      setAddressesLoading(false);
    }
  }, [isCustomer, loadAddresses]);

  const shippingLabel = formatCents(toCents(settings.shippingCost), 'PEN');
  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');
  const summary = computeCartSummary(
    items.map((item) => ({
      quantity: item.quantity,
      unitPricePenCents: toCents(item.variant.product.price),
    })),
    form.deliveryType,
    {
      shippingCostPenCents: toCents(settings.shippingCost),
      freeShippingThresholdPenCents: toCents(settings.freeShippingThreshold),
      taxRatePercent: settings.taxRate,
    },
  );

  function updateForm(patch: Partial<CheckoutForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function clearError(key: string) {
    setErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleCreateAddress(payload: AddressPayload) {
    const created = await createAddress(payload);
    setAddresses((current) => [
      created,
      ...current.map((address) =>
        created.isDefault ? { ...address, isDefault: false } : address,
      ),
    ]);
    updateForm({ addressId: created.id });
    clearError('addressId');
    setAddressDialogOpen(false);
    toast.success('Dirección guardada. La usaremos para tu entrega.');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateCheckoutForm({
      deliveryType: form.deliveryType,
      addressId: form.addressId,
      contactPhone: form.contactPhone,
      notes: form.notes,
    });
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setFormError('Revisa los datos marcados antes de confirmar tu pedido.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const order = await createOrder({
        paymentMethod: 'ONLINE',
        deliveryType: form.deliveryType,
        ...(form.deliveryType === 'DELIVERY' ? { addressId: form.addressId } : {}),
        ...(form.contactPhone.trim() ? { contactPhone: form.contactPhone.trim() } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
        idempotencyKey: idempotencyKeyRef.current,
      });
      setCreatedOrder(order);
      await refreshCart();
      toast.success('Pedido creado. Completa el pago de prueba para confirmarlo.');
    } catch (err) {
      const message = errorMessage(
        err,
        'No pudimos procesar tu pedido. Revisa los datos e inténtalo de nuevo.',
      );
      if (/stock|agotad|disponible/i.test(message)) {
        setFormError('Una prenda se quedó sin stock mientras comprabas. Actualiza tu carrito.');
        await refreshCart();
      } else {
        setFormError(message);
      }
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handlePaid() {
    if (!createdOrder || navigatedRef.current) return;
    navigatedRef.current = true;
    toast.success('¡Pago confirmado! Tu pedido ya está pagado.');
    navigate(`/checkout/gracias/${createdOrder.id}`, { replace: true });
  }

  async function handleStaffLogout() {
    await logout();
    navigate('/login?redirect=/checkout', { replace: true });
  }

  if (initializing) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
        <LoadingBlock label="Preparando tu checkout…" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/checkout" replace />;
  }

  if (!isCustomer && !createdOrder) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-20 text-center sm:px-8">
        <span className="flex size-16 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
          <Icon name="user" size={28} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
          Los pedidos online usan una cuenta de cliente
        </h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-tinta/70 sm:text-base">
          Tu cuenta tiene el rol <strong>{roleLabel(user.role)}</strong>. Para comprar en la
          tienda, cierra sesión e ingresa con una cuenta de cliente.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={() => void handleStaffLogout()}>
            <Icon name="logout" size={17} />
            Cerrar sesión e ir al checkout
          </Button>
          <Link to="/cuenta" className={buttonStyles({ variant: 'secondary' })}>
            Ir a mi cuenta
          </Link>
        </div>
      </div>
    );
  }

  if (createdOrder) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 lg:py-14">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">
          Pedido {createdOrder.code}
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-extrabold tracking-[-0.03em] text-tinta sm:text-4xl">
          Confirma tu pago
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-tinta/70 sm:text-base">
          Tu pedido quedó reservado como pendiente de pago. Completa el pago de prueba con MockPay
          para confirmarlo.
        </p>

        <div className="mt-7">
          <MockpayPanel
            order={createdOrder}
            autoStart
            onUpdate={(fresh) => setCreatedOrder(fresh)}
            onPaid={handlePaid}
          />
        </div>

        <div className="mt-6">
          <OrderSummaryCard order={createdOrder} showDetails={false} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/cuenta/pedidos/${createdOrder.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta underline-offset-4 hover:text-cobalto hover:underline"
          >
            Pagar más tarde y ver mi pedido
            <Icon name="arrowRight" size={16} />
          </Link>
          <p className="flex items-center gap-1.5 text-xs text-tinta/55">
            <Icon name="shield" size={14} />
            Pago de prueba con MockPay (sandbox)
          </p>
        </div>
      </div>
    );
  }

  if (cartLoading && items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8">
        <LoadingBlock label="Cargando tu carrito…" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-20 text-center sm:px-8">
        <span className="flex size-16 items-center justify-center rounded-full bg-hueso-dark text-tinta/65">
          <Icon name="bag" size={28} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-tinta sm:text-4xl">
          Tu carrito está vacío.
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-tinta/70 sm:text-base">
          {cartError ?? 'Agrega prendas a tu carrito para poder pagar.'}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/tienda" className={buttonStyles({ size: 'lg' })}>
            Ver la tienda
            <Icon name="arrowRight" size={18} />
          </Link>
          {cartError ? (
            <Button variant="secondary" size="lg" onClick={() => void refreshCart()}>
              <Icon name="refresh" size={17} />
              Reintentar
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <header className="max-w-2xl">
        <p className="text-xs font-bold tracking-[0.18em] text-cobalto uppercase">Checkout</p>
        <h1 className="mt-2 font-display text-4xl leading-none font-extrabold tracking-[-0.035em] text-tinta sm:text-5xl">
          Finaliza tu pedido
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-tinta/65 sm:text-base">
          Pedido a nombre de <strong className="font-semibold text-tinta">{user.fullName}</strong>{' '}
          · {user.email}
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_23rem] xl:grid-cols-[1fr_25rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="checkout-delivery-title">
            <div className="flex items-center gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-xs font-bold text-hueso">
                1
              </span>
              <h2 id="checkout-delivery-title" className="font-display text-xl font-bold tracking-tight text-tinta">
                ¿Cómo quieres recibirlo?
              </h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-labelledby="checkout-delivery-title">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                  form.deliveryType === 'DELIVERY'
                    ? 'border-cobalto bg-cobalto/[0.05] ring-1 ring-cobalto'
                    : 'border-tinta/15 hover:border-tinta/35'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  value="DELIVERY"
                  checked={form.deliveryType === 'DELIVERY'}
                  onChange={() => {
                    updateForm({ deliveryType: 'DELIVERY' });
                    clearError('addressId');
                  }}
                  className="mt-1 size-4 accent-cobalto"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-display text-base font-bold text-tinta">
                    <Icon name="truck" size={18} className="text-cobalto" />
                    Envío a domicilio
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-tinta/65">
                    {shippingLabel} · gratis desde {freeShippingLabel}
                  </span>
                  {summary.qualifiesFreeShipping ? (
                    <span className="mt-1.5 block text-xs font-semibold text-emerald-700">
                      ¡Tu pedido califica para envío gratis!
                    </span>
                  ) : null}
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                  form.deliveryType === 'PICKUP'
                    ? 'border-cobalto bg-cobalto/[0.05] ring-1 ring-cobalto'
                    : 'border-tinta/15 hover:border-tinta/35'
                }`}
              >
                <input
                  type="radio"
                  name="deliveryType"
                  value="PICKUP"
                  checked={form.deliveryType === 'PICKUP'}
                  onChange={() => {
                    updateForm({ deliveryType: 'PICKUP' });
                    clearError('addressId');
                  }}
                  className="mt-1 size-4 accent-cobalto"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-display text-base font-bold text-tinta">
                    <Icon name="store" size={18} className="text-cobalto" />
                    Recojo en tienda
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-tinta/65">
                    {settings.pickupAddress}
                  </span>
                  <span className="mt-1.5 block text-xs font-semibold text-emerald-700">
                    Gratis
                  </span>
                </span>
              </label>
            </div>
          </section>

          {form.deliveryType === 'DELIVERY' ? (
            <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="checkout-address-title">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-xs font-bold text-hueso">
                    2
                  </span>
                  <h2 id="checkout-address-title" className="font-display text-xl font-bold tracking-tight text-tinta">
                    Dirección de entrega
                  </h2>
                </div>
                {addresses.length > 0 ? (
                  <Button variant="secondary" size="sm" onClick={() => setAddressDialogOpen(true)}>
                    <Icon name="plus" size={15} />
                    Agregar dirección
                  </Button>
                ) : null}
              </div>

              {addressesError ? (
                <div className="mt-4 flex flex-col items-start gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
                  <p>{addressesError}</p>
                  <Button variant="secondary" size="sm" onClick={() => void loadAddresses()}>
                    <Icon name="refresh" size={15} />
                    Reintentar
                  </Button>
                </div>
              ) : addressesLoading ? (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-tinta/10 px-4 py-5 text-sm text-tinta/65" role="status">
                  <Spinner className="size-4 text-cobalto" />
                  Cargando tus direcciones…
                </div>
              ) : addresses.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-tinta/20 px-4 py-6 text-center">
                  <p className="text-sm text-tinta/70">
                    Aún no tienes direcciones guardadas. Agrega una para recibir tu pedido.
                  </p>
                  <Button className="mt-4" onClick={() => setAddressDialogOpen(true)}>
                    <Icon name="plus" size={16} />
                    Agregar dirección
                  </Button>
                </div>
              ) : (
                <div className="mt-4 grid gap-3" role="radiogroup" aria-labelledby="checkout-address-title">
                  {addresses.map((address) => {
                    const selected = form.addressId === address.id;
                    return (
                      <label
                        key={address.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${
                          selected
                            ? 'border-cobalto bg-cobalto/[0.05] ring-1 ring-cobalto'
                            : 'border-tinta/15 hover:border-tinta/35'
                        }`}
                      >
                        <input
                          type="radio"
                          name="addressId"
                          value={address.id}
                          checked={selected}
                          onChange={() => {
                            updateForm({ addressId: address.id });
                            clearError('addressId');
                          }}
                          className="mt-1 size-4 accent-cobalto"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-base font-bold text-tinta">
                              {address.label || 'Dirección'}
                            </span>
                            {address.isDefault ? <Badge tone="info">Predeterminada</Badge> : null}
                          </span>
                          <span className="mt-1 block text-sm leading-relaxed text-tinta/75">
                            {formatAddressLine(address)}
                          </span>
                          <span className="mt-1 block text-xs text-tinta/55">
                            {address.recipientName} · {address.phone}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {errors.addressId ? (
                <p role="alert" className="mt-2 text-xs font-medium text-red-700">
                  {errors.addressId}
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="checkout-data-title">
            <div className="flex items-center gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-xs font-bold text-hueso">
                {form.deliveryType === 'DELIVERY' ? 3 : 2}
              </span>
              <h2 id="checkout-data-title" className="font-display text-xl font-bold tracking-tight text-tinta">
                Tus datos
              </h2>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <Field
                label="Teléfono de contacto"
                htmlFor="checkout-phone"
                error={errors.contactPhone}
                hint={
                  form.deliveryType === 'DELIVERY'
                    ? 'Si lo dejas vacío, usaremos el teléfono de la dirección elegida.'
                    : 'Si lo dejas vacío, usaremos el teléfono de tu cuenta.'
                }
                optional
              >
                <Input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+51 999 444 555"
                  value={form.contactPhone}
                  invalid={Boolean(errors.contactPhone)}
                  aria-describedby={
                    errors.contactPhone ? 'checkout-phone-error' : 'checkout-phone-hint'
                  }
                  onChange={(event) => {
                    updateForm({ contactPhone: event.target.value });
                    clearError('contactPhone');
                  }}
                />
              </Field>

              <Field
                label="Notas para tu pedido"
                htmlFor="checkout-notes"
                error={errors.notes}
                optional
              >
                <Textarea
                  id="checkout-notes"
                  rows={3}
                  maxLength={300}
                  placeholder="Ej. Entregar por la tarde, llamar antes de llegar."
                  value={form.notes}
                  invalid={Boolean(errors.notes)}
                  aria-describedby={errors.notes ? 'checkout-notes-error' : undefined}
                  onChange={(event) => {
                    updateForm({ notes: event.target.value });
                    clearError('notes');
                  }}
                />
              </Field>
            </div>
          </section>

          <section className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-5 sm:p-6" aria-labelledby="checkout-payment-title">
            <div className="flex items-center gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-tinta text-xs font-bold text-hueso">
                {form.deliveryType === 'DELIVERY' ? 4 : 3}
              </span>
              <h2 id="checkout-payment-title" className="font-display text-xl font-bold tracking-tight text-tinta">
                Método de pago
              </h2>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-cobalto bg-cobalto/[0.05] p-4 ring-1 ring-cobalto">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cobalto text-hueso">
                <Icon name="card" size={19} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-bold text-tinta">
                    MockPay (pago de prueba)
                  </p>
                  <Badge tone="cobalto">Sandbox</Badge>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-tinta/70">
                  Se cobra en dólares (US$) con el tipo de cambio de la tienda: 1 US$ = S/{' '}
                  {Number(penPerUsd).toFixed(2)}. No se realiza ningún cobro real.
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-28" aria-label="Resumen y confirmación">
          <div className="rounded-[1.5rem] border border-tinta/10 bg-[#fffdf8] p-4 sm:p-5">
            <h2 className="font-display text-lg font-bold tracking-tight text-tinta">
              Tu pedido ({summary.itemCount})
            </h2>
            <ul className="mt-3 space-y-2.5">
              {items.map((item) => (
                <li key={item.variantId}>
                  <CartLineItem item={item} compact />
                </li>
              ))}
            </ul>
          </div>

          <CartSummary
            items={items}
            deliveryType={form.deliveryType}
            footer={
              <div className="space-y-3">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                  >
                    <Icon name="alert" size={18} className="mt-0.5 shrink-0" />
                    <p className="leading-snug">{formError}</p>
                  </div>
                ) : null}
                <Button type="submit" size="lg" fullWidth loading={submitting}>
                  {!submitting ? <Icon name="lock" size={17} /> : null}
                  Confirmar pedido y pagar
                </Button>
                <p className="text-center text-xs leading-relaxed text-tinta/60">
                  Se registrará un pedido por{' '}
                  <strong className="font-semibold text-tinta">
                    {formatCents(
                      form.deliveryType === 'DELIVERY'
                        ? summary.totalPenCents
                        : summary.subtotalPenCents,
                      'PEN',
                    )}
                  </strong>{' '}
                  y pasarás a MockPay (sandbox) para completar el pago de prueba.
                </p>
              </div>
            }
          />
        </aside>
      </form>

      <Dialog
        open={addressDialogOpen}
        onClose={() => setAddressDialogOpen(false)}
        title="Agregar dirección"
        description="La usaremos para entregar tu pedido a domicilio."
        size="lg"
      >
        <AddressForm
          key={addresses.length}
          onSubmit={handleCreateAddress}
          onCancel={() => setAddressDialogOpen(false)}
          submitLabel="Guardar y usar esta dirección"
          idPrefix="checkout-address"
        />
      </Dialog>
    </div>
  );
}
