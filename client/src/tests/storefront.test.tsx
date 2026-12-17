import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { formatPhp } from '../lib/money';
import { isValidPhMobile, isSafeInternalReturnTo } from '../lib/validation';
import { useShopStore } from '../stores/useShopStore';
import { Footer } from '../components/layout/Footer';
import { VariantPicker } from '../features/catalog/VariantPicker';

describe('Client formatters & validation', () => {
  it('formats PHP centavos cleanly', () => {
    expect(formatPhp(39500)).toBe('₱395');
    expect(formatPhp(82500)).toBe('₱825');
    expect(formatPhp(115150)).toBe('₱1,151.50');
    expect(formatPhp(150000)).toBe('₱1,500');
  });

  it('validates Philippine mobile formats and safe internal return paths', () => {
    expect(isValidPhMobile('09000000000')).toBe(true);
    expect(isValidPhMobile('+639171234567')).toBe(true);
    expect(isValidPhMobile('12345')).toBe(false);

    expect(isSafeInternalReturnTo('/checkout')).toBe('/checkout');
    expect(isSafeInternalReturnTo('//evil.example')).toBe('/');
    expect(isSafeInternalReturnTo('https://evil.example')).toBe('/');
  });
});

describe('Bag store merging and limits', () => {
  beforeEach(() => {
    useShopStore.getState().clearBag();
  });

  it('merges identical SKUs and keeps different shades separate', () => {
    useShopStore.getState().addToBag({ sku: 'MB01-01', productSlug: 'rose-letter-lipstick', qty: 2 }, 11);
    useShopStore.getState().addToBag({ sku: 'MB01-01', productSlug: 'rose-letter-lipstick', qty: 1 }, 11);
    useShopStore.getState().addToBag({ sku: 'MB01-02', productSlug: 'rose-letter-lipstick', qty: 1 }, 12);

    const bag = useShopStore.getState().bag;
    expect(bag).toHaveLength(2);
    expect(bag.find((b) => b.sku === 'MB01-01')?.qty).toBe(3);
    expect(bag.find((b) => b.sku === 'MB01-02')?.qty).toBe(1);
  });
});

describe('Footer credit & VariantPicker accessibility', () => {
  it('renders exact team credit and copyright in Footer', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );
    expect(screen.getByText('© 2026 MÉLORA Beauty. All rights reserved.')).toBeInTheDocument();
    expect(screen.getByText(/Jen B\. Opeso and Groupmates/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'love' })).toBeInTheDocument();
  });

  it('shows Sold out for Dahlia (MB02-02) and announces selected shade', async () => {
    const user = userEvent.setup();
    let selected: string | null = null;
    const { rerender } = render(
      <VariantPicker
        variants={[
          { sku: 'MB02-01', label: 'Merlot', hex: '#842639', stock: 12 },
          { sku: 'MB02-02', label: 'Dahlia', hex: '#ab3546', stock: 0 },
        ]}
        selectedSku={selected}
        onSelect={(v) => {
          selected = v.sku;
        }}
      />,
    );

    const dahliaBtn = screen.getByRole('radio', { name: /Dahlia, Sold out/i });
    await user.click(dahliaBtn);
    expect(selected).toBe('MB02-02');

    rerender(
      <VariantPicker
        variants={[
          { sku: 'MB02-01', label: 'Merlot', hex: '#842639', stock: 12 },
          { sku: 'MB02-02', label: 'Dahlia', hex: '#ab3546', stock: 0 },
        ]}
        selectedSku="MB02-02"
        onSelect={() => {}}
      />,
    );
    expect(screen.getAllByText(/Sold out/i).length).toBeGreaterThan(0);
  });
});
