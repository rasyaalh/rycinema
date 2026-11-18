import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ALL_CINEMAS, CinemaLocation, CITIES_WEST_TO_EAST } from './data/cinemaData';
import { CoolNavbar } from './components/CoolNavbar';
import { CinemaAccordionItem } from './components/CinemaAccordionItem';
import { CinemaEditorModal } from './components/CinemaEditorModal';
import { CinemaManagementView } from './components/CinemaManagementView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Search, Film, X, CheckCircle2, Info, ArrowUpDown, ChevronDown, Check } from 'lucide-react';
import { 
  subscribeToCinemas, 
  saveCinemaToFirestore, 
  deleteCinemaFromFirestore, 
  resetCinemasInFirestore 
} from './services/cinemaService';

export type CinemaSortOption = 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc';

export const SORT_OPTIONS: { id: CinemaSortOption; label: string }[] = [
  { id: 'name-asc', label: 'Abjad A — Z' },
  { id: 'name-desc', label: 'Abjad Z — A' },
  { id: 'price-asc', label: 'Harga Terendah (Silver)' },
  { id: 'price-desc', label: 'Harga Tertinggi (Silver)' },
];

const STORAGE_KEY = 'rycinema_custom_cinemas_v3';

export default function App() {
  // Cinema data initialized from ALL_CINEMAS (or fallback localStorage if offline)
  const [cinemas, setCinemas] = useState<CinemaLocation[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (err) {
        console.error('Error loading saved cinemas from localStorage:', err);
      }
    }
    return ALL_CINEMAS;
  });

  // Real-time listener: Listen to Cloud Firestore for live updates across ALL devices & users
  useEffect(() => {
    const unsubscribe = subscribeToCinemas((firestoreCinemas) => {
      if (firestoreCinemas && firestoreCinemas.length > 0) {
        setCinemas(firestoreCinemas);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(firestoreCinemas));
        } catch (e) {
          console.error(e);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Save changes to localStorage as local offline backup
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cinemas));
    } catch (err) {
      console.error('Error saving cinemas to localStorage:', err);
    }
  }, [cinemas]);

  // View state: 'browse' for regular cinema explorer, 'edit' for cinema data manager
  const [currentView, setCurrentView] = useState<'browse' | 'edit'>('browse');

  // Toast notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // Auto-dismiss toast after 3.5 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Filter states
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedStudios, setSelectedStudios] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<CinemaSortOption>('name-asc');
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Modal states for creating / editing cinema
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editingCinema, setEditingCinema] = useState<CinemaLocation | null>(null);

  // Studio filter options using plain text matching each studio's signature color
  const studioFilterOptions = [
    {
      id: 'imax',
      label: 'IMAX',
      activeClass: 'bg-blue-600 text-white border-blue-500 ring-1 ring-blue-400 shadow-md',
      inactiveClass: 'text-blue-400 bg-blue-950/30 hover:bg-blue-950/60 border-blue-900/60',
    },
    {
      id: 'screenx',
      label: 'ScreenX',
      activeClass: 'bg-rose-600 text-white border-rose-500 ring-1 ring-rose-400 shadow-md',
      inactiveClass: 'text-rose-400 bg-rose-950/30 hover:bg-rose-950/60 border-rose-900/60',
    },
    {
      id: 'fourdx',
      label: '4DX',
      activeClass: 'bg-emerald-600 text-white border-emerald-500 ring-1 ring-emerald-400 shadow-md',
      inactiveClass: 'text-emerald-400 bg-emerald-950/30 hover:bg-emerald-950/60 border-emerald-900/60',
    },
    {
      id: 'diamond',
      label: 'Diamond Studio',
      activeClass: 'bg-cyan-600 text-white border-cyan-500 ring-1 ring-cyan-400 shadow-md',
      inactiveClass: 'text-cyan-400 bg-cyan-950/30 hover:bg-cyan-950/60 border-cyan-900/60',
    },
    {
      id: 'gold',
      label: 'Gold Studio',
      activeClass: 'bg-amber-600 text-white border-amber-500 ring-1 ring-amber-400 shadow-md',
      inactiveClass: 'text-amber-400 bg-amber-950/30 hover:bg-amber-950/60 border-amber-900/60',
    },
    {
      id: 'silver',
      label: 'Silver Studio',
      activeClass: 'bg-neutral-600 text-white border-neutral-500 ring-1 ring-neutral-400 shadow-md',
      inactiveClass: 'text-neutral-300 bg-neutral-900 hover:bg-neutral-800 border-neutral-700/70',
    },
  ];

  const toggleStudio = (id: string) => {
    setSelectedStudios((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  // Helper to extract base price for Silver Studio (weekday or alternate)
  const getSilverBasePrice = (c: CinemaLocation): number => {
    const hasSilver = Boolean(c.studios?.silver && c.studios.silver > 0);
    if (!hasSilver) return 0;
    const p = c.pricing?.silver;
    if (!p) return 0;
    return p.weekday || p.friday || p.weekend || 0;
  };

  // Distinct cities list from actual data and standard list
  const existingCities = useMemo(() => {
    const set = new Set<string>();
    CITIES_WEST_TO_EAST.forEach((c) => set.add(c));
    cinemas.forEach((c) => set.add(c.city));
    return Array.from(set);
  }, [cinemas]);

  // Filter and sort for browse view
  const sortedAndFilteredCinemas = useMemo(() => {
    const list = cinemas.filter((cinema) => {
      // 1. Text Search Filter
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matches =
          cinema.name.toLowerCase().includes(q) ||
          cinema.city.toLowerCase().includes(q) ||
          cinema.address.toLowerCase().includes(q);
        if (!matches) return false;
      } else {
        // 2. City Filter (strictly from navbar dropdown)
        if (selectedCity !== 'all') {
          if (cinema.city.toLowerCase() !== selectedCity.toLowerCase()) {
            return false;
          }
        }
      }

      // 3. Multi-Studio Filter (OR logic: if selected, must have at least one)
      if (selectedStudios.length > 0) {
        const hasMatch = selectedStudios.some((sId) => {
          const count = (cinema.studios as Record<string, number | undefined>)[sId];
          return Boolean(count && count > 0);
        });
        if (!hasMatch) return false;
      }

      return true;
    });

    // 4 Sorting Options:
    // 1. Abjad A-Z
    // 2. Abjad Z-A
    // 3. Dari harga termurah studio silvernya
    // 4. Dari harga termahal studio silvernya
    return list.sort((a, b) => {
      if (sortBy === 'name-desc') {
        return b.name.localeCompare(a.name, 'id', { sensitivity: 'base' });
      }

      if (sortBy === 'price-asc') {
        const pA = getSilverBasePrice(a);
        const pB = getSilverBasePrice(b);
        if (pA > 0 && pB > 0) {
          if (pA !== pB) return pA - pB;
          return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
        }
        if (pA > 0 && pB <= 0) return -1;
        if (pA <= 0 && pB > 0) return 1;
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      }

      if (sortBy === 'price-desc') {
        const pA = getSilverBasePrice(a);
        const pB = getSilverBasePrice(b);
        if (pA > 0 && pB > 0) {
          if (pA !== pB) return pB - pA;
          return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
        }
        if (pA > 0 && pB <= 0) return -1;
        if (pA <= 0 && pB > 0) return 1;
        return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      }

      // Default: 'name-asc' (Abjad A — Z)
      return a.name.localeCompare(a.name, 'id', { sensitivity: 'base' });
    });
  }, [cinemas, selectedCity, selectedStudios, searchQuery, sortBy]);

  // Handlers for Data Mutations (Live via Cloud Firestore without login)
  const handleSaveCinema = async (cinema: CinemaLocation) => {
    // Immediately update local state so changes (such as studio removal) reflect instantly
    setCinemas((prev) => {
      const exists = prev.some((c) => c.id === cinema.id);
      const next = exists 
        ? prev.map((c) => (c.id === cinema.id ? cinema : c))
        : [...prev, cinema];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });

    setEditingCinema(null);
    setIsEditorModalOpen(false);

    try {
      await saveCinemaToFirestore(cinema);
      setToast({
        message: `Perubahan "${cinema.name}" berhasil disimpan & live untuk semua pengguna!`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to save to Firestore:', err);
      setToast({
        message: 'Gagal menyimpan ke Cloud database.',
        type: 'info',
      });
    }
  };

  const handleDeleteCinema = async (id: string) => {
    setCinemas((prev) => {
      const next = prev.filter((c) => c.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });

    try {
      await deleteCinemaFromFirestore(id);
      setToast({
        message: 'Bioskop berhasil dihapus.',
        type: 'info',
      });
    } catch (err) {
      console.error('Failed to delete from Firestore:', err);
      setToast({
        message: 'Gagal menghapus bioskop.',
        type: 'info',
      });
    }
  };

  const handleResetToDefault = async () => {
    try {
      await resetCinemasInFirestore();
      setCinemas(ALL_CINEMAS);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(ALL_CINEMAS));
      } catch (e) {
        console.error(e);
      }
      setToast({
        message: 'Seluruh data bioskop dikembalikan ke default.',
        type: 'info',
      });
    } catch (err) {
      console.error('Failed to reset in Firestore:', err);
      setCinemas(ALL_CINEMAS);
    }
  };

  const handleOpenAddNew = () => {
    setEditingCinema(null);
    setIsEditorModalOpen(true);
  };

  const handleOpenEdit = (cinema: CinemaLocation) => {
    setEditingCinema(JSON.parse(JSON.stringify(cinema)));
    setIsEditorModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#07080b] text-[#ffffff] flex flex-col font-sans">
      {/* Top Navbar with League Spartan font, City Selector & View Switcher */}
      <CoolNavbar
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          setSelectedCity(city);
          setSearchQuery('');
        }}
        currentView={currentView}
        onChangeView={(view) => {
          setCurrentView(view);
          setSearchQuery('');
        }}
        cinemas={cinemas}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-3.5 sm:px-6 py-5 sm:py-6 space-y-4 sm:space-y-5">
        {/* VIEW 1: KELOLA / EDIT DATA BIOSKOP */}
        {currentView === 'edit' ? (
          <CinemaManagementView
            cinemas={cinemas}
            selectedCity={selectedCity}
            onSelectCity={(city) => {
              setSelectedCity(city);
              setSearchQuery('');
            }}
            allCities={existingCities}
            onAddNew={handleOpenAddNew}
            onEdit={handleOpenEdit}
            onDelete={handleDeleteCinema}
            onResetToDefault={handleResetToDefault}
          />
        ) : (
          /* VIEW 2: DAFTAR BIOSKOP PUBLIK */
          <>
            {/* Controls: Search Bar & Studio Filter (Text with signature colors) */}
            <div className="bg-[#10121a] border border-neutral-800 rounded-2xl sm:rounded-xl p-3.5 sm:p-4 space-y-3 sm:space-y-3.5 shadow-sm">
              {/* Search Bar with mobile-friendly font sizing (prevents iOS auto-zoom) */}
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama bioskop atau kota..."
                  className="w-full bg-[#08090d] border border-neutral-700/80 rounded-xl sm:rounded-lg pl-9 pr-9 py-2.5 sm:py-2 text-sm sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-all touch-manipulation"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1 touch-manipulation"
                    title="Hapus pencarian"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Studio Type Selector Filter - Text Only with Signature Colors & Horizontal Touch Scroll */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none touch-pan-x [-webkit-overflow-scrolling:touch]">
                {studioFilterOptions.map((opt) => {
                  const isSelected = selectedStudios.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleStudio(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all border touch-manipulation active:scale-95 ${
                        isSelected ? opt.activeClass : opt.inactiveClass
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                {selectedStudios.length > 0 && (
                  <button
                    onClick={() => setSelectedStudios([])}
                    className="text-[11px] text-neutral-400 hover:text-white underline whitespace-nowrap px-2 shrink-0 touch-manipulation"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Section Header with Sort Selector on the Right of Daftar Bioskop */}
            <div className="flex items-center justify-between pt-1 px-0.5 gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-bold text-white uppercase tracking-wide">
                    {selectedCity === 'all' ? (
                      <span>Daftar Bioskop ({sortedAndFilteredCinemas.length})</span>
                    ) : (
                      <span>Bioskop di {selectedCity} ({sortedAndFilteredCinemas.length})</span>
                    )}
                  </h2>
                  {selectedStudios.length > 0 && (
                    <span className="text-[10px] sm:text-[11px] text-red-400 font-semibold uppercase bg-red-950/60 border border-red-800/60 px-2 py-0.5 rounded">
                      {selectedStudios.length} Format
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-neutral-400 block mt-0.5">
                  {sortBy === 'name-asc' && 'Diurutkan sesuai abjad (A — Z)'}
                  {sortBy === 'name-desc' && 'Diurutkan sesuai abjad (Z — A)'}
                  {sortBy === 'price-asc' && 'Diurutkan dari Harga Terendah (Silver)'}
                  {sortBy === 'price-desc' && 'Diurutkan dari Harga Tertinggi (Silver)'}
                </span>
              </div>

              {/* Right Side: Custom Sort Dropdown (styled like city selection UI) */}
              <div className="relative shrink-0" ref={sortDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsSortOpen(!isSortOpen)}
                  className="flex items-center gap-1.5 sm:gap-2 bg-[#12141c] hover:bg-[#181b26] border border-neutral-700/80 hover:border-red-600/70 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-semibold text-white transition-all shadow-md group shrink-0 touch-manipulation cursor-pointer"
                  title="Pilih urutan daftar bioskop"
                >
                  <ArrowUpDown className="w-3.5 h-3.5 text-red-500 shrink-0 group-hover:scale-110 transition-transform" />
                  <span className="font-bold tracking-wide truncate max-w-[125px] xs:max-w-[160px] sm:max-w-[200px] text-neutral-100">
                    {SORT_OPTIONS.find((o) => o.id === sortBy)?.label || 'Abjad A — Z'}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-400 group-hover:text-white transition-transform duration-200 shrink-0 ${
                      isSortOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Dropdown Menu - matching city dropdown look & feel */}
                {isSortOpen && (
                  <div className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] bg-[#101218] border border-neutral-700/90 rounded-2xl sm:rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.9)] z-50 overflow-hidden animate-fadeIn">
                    {/* Dropdown Header */}
                    <div className="p-3 border-b border-neutral-800 bg-[#161822]">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
                        Urutan Daftar Bioskop
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-0.5">
                        Pilih susunan tampilan bioskop
                      </div>
                    </div>

                    {/* Options List without numbers */}
                    <div className="p-1.5 divide-y divide-neutral-800/40 space-y-1">
                      {SORT_OPTIONS.map((opt) => {
                        const isSelected = sortBy === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id);
                              setIsSortOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer touch-manipulation ${
                              isSelected
                                ? 'bg-red-700 text-white font-bold'
                                : 'hover:bg-neutral-800/70 text-neutral-200'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0 ml-2" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Vertical List of Cinemas (Turun ke bawah, 1 Kolom) */}
            {sortedAndFilteredCinemas.length === 0 ? (
              <div className="p-8 sm:p-12 text-center bg-[#10121a] border border-neutral-800 rounded-2xl space-y-3">
                <Film className="w-10 h-10 text-neutral-600 mx-auto" />
                <h3 className="text-base font-bold text-white">Tidak ada bioskop ditemukan</h3>
                <p className="text-xs text-neutral-400">
                  Coba ganti kata kunci pencarian atau reset filter studio.
                </p>
                <button
                  onClick={() => {
                    setSelectedCity('all');
                    setSelectedStudios([]);
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-red-700 hover:bg-red-600 rounded-lg transition-colors touch-manipulation cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              <div className="flex flex-col space-y-2.5">
                {sortedAndFilteredCinemas.map((cinema) => (
                  <CinemaAccordionItem 
                    key={cinema.id} 
                    cinema={cinema} 
                    onEdit={handleOpenEdit}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Offline Status Badge for Spotty Mobile Connections */}
      <OfflineIndicator />

      {/* Cinema Editor Modal (Add / Edit Cinema & Studio Specifications) */}
      <CinemaEditorModal
        isOpen={isEditorModalOpen}
        onClose={() => {
          setIsEditorModalOpen(false);
          setEditingCinema(null);
        }}
        onSave={handleSaveCinema}
        initialCinema={editingCinema}
        existingCities={existingCities}
        defaultCity={selectedCity !== 'all' ? selectedCity : 'Jakarta'}
      />

      {/* Floating Toast Notification - Mobile Centered with Safe Area */}
      {toast && (
        <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:bottom-6 z-50 flex items-center justify-center sm:justify-start gap-2.5 bg-[#141724] border border-red-500/80 shadow-[0_10px_40px_rgba(0,0,0,0.9)] px-4 py-3 rounded-xl text-white text-xs font-bold animate-fadeIn mb-[env(safe-area-inset-bottom)]">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Clean Footer with Safe Area Support */}
      <footer className="bg-[#050608] border-t border-neutral-900 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-xs text-neutral-500 mt-12">
        <div className="max-w-3xl mx-auto px-4 space-y-1">
          <div className="font-semibold text-neutral-400">
            RyCinema Networks Indonesia
          </div>
          <div className="text-[11px]">
            {cinemas.length} Bioskop Terdaftar di Indonesia
          </div>
        </div>
      </footer>
    </div>
  );
}
