import React, { useState, useRef, useEffect } from 'react';
import { Film, MapPin, ChevronDown, Check, Search, X, SlidersHorizontal } from 'lucide-react';
import { CITIES_WEST_TO_EAST, CinemaLocation } from '../data/cinemaData';

interface CoolNavbarProps {
  selectedCity: string;
  onSelectCity: (city: string) => void;
  currentView: 'browse' | 'edit';
  onChangeView: (view: 'browse' | 'edit') => void;
  cinemas: CinemaLocation[];
}

export const CoolNavbar: React.FC<CoolNavbarProps> = ({
  selectedCity,
  onSelectCity,
  currentView,
  onChangeView,
  cinemas,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Dynamic cinema counts per city from actual cinema state
  const cityCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    cinemas.forEach((c) => {
      map[c.city] = (map[c.city] || 0) + 1;
    });
    return map;
  }, [cinemas]);

  // Distinct cities list based on west-to-east ordering and any new cities added by user
  const allAvailableCities = React.useMemo(() => {
    const citySet = new Set<string>();
    // Add existing ordered ones that have at least one cinema or in standard list
    CITIES_WEST_TO_EAST.forEach((c) => citySet.add(c));
    cinemas.forEach((c) => citySet.add(c.city));
    return Array.from(citySet);
  }, [cinemas]);

  // Filtered cities in dropdown
  const filteredCities = React.useMemo(() => {
    if (!citySearch.trim()) return allAvailableCities;
    const q = citySearch.toLowerCase();
    return allAvailableCities.filter((c) => c.toLowerCase().includes(q));
  }, [citySearch, allAvailableCities]);

  const activeCityLabel =
    selectedCity === 'all'
      ? 'Semua Kota'
      : selectedCity;

  return (
    <header className="sticky top-0 z-50 bg-[#07080b]/95 backdrop-blur-md border-b border-red-950/80 shadow-[0_4px_24px_rgba(0,0,0,0.7)] pt-[env(safe-area-inset-top)]">
      {/* Top micro red accent glow line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-red-600 to-transparent shadow-[0_0_10px_rgba(220,38,38,0.8)]" />

      <div className="max-w-4xl mx-auto px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Sleek Brand Lockup */}
        <div
          onClick={() => {
            onChangeView('browse');
            onSelectCity('all');
            setIsOpen(false);
          }}
          className="flex items-center gap-2 sm:gap-3 cursor-pointer group select-none shrink-0 touch-manipulation"
        >
          <div className="relative">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-white shadow-[0_0_14px_rgba(220,38,38,0.4)] border border-red-500/30 group-hover:scale-105 transition-transform duration-200">
              <Film className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="absolute -inset-0.5 bg-red-600/30 rounded-lg blur-sm -z-10 group-hover:bg-red-600/50 transition-colors" />
          </div>

          <div>
            <span className="font-brand font-black text-xl sm:text-3xl tracking-tight text-white group-hover:text-red-500 transition-colors block leading-none">
              RyCinema
            </span>
          </div>
        </div>

        {/* Center / Right: View Mode Switcher + Custom City Dropdown */}
        <div className="flex items-center gap-1.5 sm:gap-2">

          <div className="flex items-center bg-[#10121a] p-1 rounded-xl border border-neutral-800 shrink-0">
            <button
              onClick={() => onChangeView('browse')}
              className={`p-2 rounded-lg transition-all flex items-center justify-center touch-manipulation cursor-pointer ${
                currentView === 'browse'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
              title="Daftar Bioskop"
              aria-label="Daftar Bioskop"
            >
              <Film className="w-4 h-4 shrink-0" />
            </button>
            <button
              onClick={() => onChangeView('edit')}
              className={`p-2 rounded-lg transition-all flex items-center justify-center touch-manipulation cursor-pointer ${
                currentView === 'edit'
                  ? 'bg-red-700 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
              title="Edit & Kelola Data Bioskop"
              aria-label="Edit & Kelola Data Bioskop"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* Right: Custom City Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-1 sm:gap-2 bg-[#12141c] hover:bg-[#181b26] border border-neutral-700/80 hover:border-red-600/70 px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold text-white transition-all shadow-md group shrink-0 touch-manipulation"
            >
              <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 group-hover:scale-110 transition-transform" />
              <span className="uppercase tracking-wide font-bold max-w-[70px] xs:max-w-[90px] sm:max-w-[150px] truncate text-neutral-100">
                {activeCityLabel}
              </span>
              {selectedCity !== 'all' && (
                <span className="text-[10px] text-red-400 font-mono font-bold bg-red-950/70 border border-red-800/60 px-1.5 py-0.2 rounded hidden sm:inline">
                  {cityCounts[selectedCity] || 0}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-400 group-hover:text-white transition-transform duration-200 shrink-0 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dropdown Menu - fully responsive on narrow screens */}
            {isOpen && (
              <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm bg-[#101218] border border-neutral-700/90 rounded-2xl sm:rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.9)] z-50 overflow-hidden animate-fadeIn">
                {/* Dropdown Header */}
                <div className="p-3 border-b border-neutral-800 bg-[#161822]">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-red-400 mb-2">
                    Pilih Kota Bioskop
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={citySearch}
                      onChange={(e) => setCitySearch(e.target.value)}
                      placeholder="Cari nama kota..."
                      className="w-full bg-[#090b0f] border border-neutral-700 rounded-md pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600"
                      autoFocus
                    />
                    {citySearch && (
                      <button
                        onClick={() => setCitySearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* City Options List */}
                <div className="max-h-64 overflow-y-auto p-1.5 divide-y divide-neutral-800/40">
                  {/* Option: Semua Kota */}
                  <button
                    onClick={() => {
                      onSelectCity('all');
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                      selectedCity === 'all'
                        ? 'bg-red-700 text-white font-bold'
                        : 'hover:bg-neutral-800/70 text-neutral-200'
                    }`}
                  >
                    <span className="uppercase">Semua Kota</span>
                    <span className="text-[10px] opacity-80 font-mono">
                      {cinemas.length} Bioskop
                    </span>
                  </button>

                  {filteredCities.map((city) => {
                    const isSelected = selectedCity.toLowerCase() === city.toLowerCase();
                    const count = cityCounts[city] || 0;
                    return (
                      <button
                        key={city}
                        onClick={() => {
                          onSelectCity(city);
                          setIsOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                          isSelected
                            ? 'bg-red-700 text-white font-bold'
                            : 'hover:bg-neutral-800/70 text-neutral-200'
                        }`}
                      >
                        <span className="uppercase">{city}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-neutral-400 font-mono">
                            {count} Bioskop
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

