// Clean data structure for RyCinema - Simple West to East order
import rawCinemas from './cinemas.json';

export interface StudioPricing {
  weekday?: number; // Mon-Thu
  friday?: number;  // Friday
  weekend?: number; // Sat-Sun
}

export function formatRupiahPrice(amount?: number): string {
  if (amount === undefined || amount === null || isNaN(amount) || amount === 0) {
    return 'Rp 0';
  }
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export interface CinemaLocation {
  id: string;
  name: string;
  city: string;
  address: string;
  studios: {
    imax?: number;
    screenx?: number;
    fourdx?: number;
    diamond?: number;
    gold?: number;
    silver?: number;
  };
  pricing?: {
    imax?: StudioPricing;
    screenx?: StudioPricing;
    fourdx?: StudioPricing;
    diamond?: StudioPricing;
    gold?: StudioPricing;
    silver?: StudioPricing;
    [key: string]: StudioPricing | undefined;
  };
  totalStudios: number;
}

// 54 Cities ordered from WEST (Barat) to EAST (Timur)
export const CITIES_WEST_TO_EAST: string[] = [
  'Binjai',
  'Medan',
  'Pematang Siantar',
  'Padang',
  'Duri',
  'Pekanbaru',
  'Lubuklinggau',
  'Jambi',
  'Batam',
  'Prabumulih',
  'Palembang',
  'Bandar Lampung',
  'Serang',
  'Tangerang',
  'Jakarta',
  'Depok',
  'Bogor',
  'Bekasi',
  'Cikarang',
  'Purwakarta',
  'Cikampek',
  'Bandung',
  'Cirebon',
  'Tegal',
  'Purwokerto',
  'Yogyakarta',
  'Semarang',
  'Solo',
  'Ponorogo',
  'Madiun',
  'Kediri',
  'Blitar',
  'Mojokerto',
  'Batu',
  'Malang',
  'Sidoarjo',
  'Gresik',
  'Surabaya',
  'Probolinggo',
  'Jember',
  'Ketapang',
  'Sampit',
  'Banjarmasin',
  'Banjarbaru',
  'Bali',
  'Mataram',
  'Balikpapan',
  'Samarinda',
  'Makassar',
  'Kendari',
  'Baubau',
  'Manado',
  'Kupang',
  'Sorong'
];

export const ALL_CINEMAS: CinemaLocation[] = rawCinemas as unknown as CinemaLocation[];

// Helper to filter cinemas
export function getCinemasByCity(city: string): CinemaLocation[] {
  if (!city || city === 'all') return ALL_CINEMAS;
  return ALL_CINEMAS.filter((c) => c.city.toLowerCase() === city.toLowerCase());
}
