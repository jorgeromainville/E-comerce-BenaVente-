import { useMemo } from 'react';
import { Benefits } from '../components/home/Benefits';
import { CategoryGrid } from '../components/home/CategoryGrid';
import { ClosingCta } from '../components/home/ClosingCta';
import { Editorial } from '../components/home/Editorial';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { Hero } from '../components/home/Hero';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useSeo';
import { absoluteUrl, DEFAULT_DESCRIPTION, SITE_URL } from '../lib/site';

export function HomePage() {
  const { settings } = useSettings();

  const jsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: settings.storeName,
      description: DEFAULT_DESCRIPTION,
      url: SITE_URL,
      image: absoluteUrl('/images/og-benavente.png'),
      email: settings.storeEmail,
      telephone: settings.storePhone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.pickupAddress,
        addressCountry: 'PE',
      },
      sameAs: [`https://instagram.com/${settings.instagram.replace(/^@/, '')}`],
    }),
    [settings],
  );

  useSeo({
    title: 'BenaVente — Ropa funcional hecha en Perú',
    description: DEFAULT_DESCRIPTION,
    path: '/',
    jsonLd,
  });

  return (
    <>
      <Hero />
      <Benefits />
      <CategoryGrid />
      <FeaturedProducts />
      <Editorial />
      <ClosingCta />
    </>
  );
}
