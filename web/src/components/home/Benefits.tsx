import { useSettings } from '../../context/SettingsContext';
import { formatCents, toCents } from '../../logic/money.ts';
import { Icon, type IconName } from '../ui/Icon';

interface Benefit {
  icon: IconName;
  title: string;
  text: string;
}

export function Benefits() {
  const { settings } = useSettings();
  const freeShippingLabel = formatCents(toCents(settings.freeShippingThreshold), 'PEN');

  const benefits: Benefit[] = [
    {
      icon: 'leaf',
      title: 'Algodón pima peruano',
      text: 'Tejido suave y de caída limpia en nuestros polos.',
    },
    {
      icon: 'truck',
      title: 'Envío a todo el Perú',
      text: `Gratis desde ${freeShippingLabel} en compras con envío a domicilio.`,
    },
    {
      icon: 'store',
      title: 'Recojo en Miraflores',
      text: settings.pickupAddress,
    },
    {
      icon: 'card',
      title: 'Paga en soles o dólares',
      text: 'Cambia entre S/ y US$ cuando quieras. El pedido se registra en soles.',
    },
  ];

  return (
    <section aria-label="Beneficios de comprar en BenaVente" className="border-y border-tinta/10 bg-[#fffdf8]/60">
      <div className="mx-auto grid w-full max-w-7xl gap-x-6 gap-y-7 px-5 py-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:px-10">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cobalto/10 text-cobalto">
              <Icon name={benefit.icon} size={21} />
            </span>
            <div>
              <h3 className="font-display text-base font-bold tracking-tight text-tinta">
                {benefit.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-tinta/65">{benefit.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
