import React, { useState, useMemo } from 'react';
import { CinemaLocation, ALL_CINEMAS } from '../data/cinemaData';
import { 
  Building2, 
  Search, 
  Plus, 
  Edit3, 
  Trash2, 
  RotateCcw, 
  MapPin, 
  Film, 
  AlertTriangle, 
  Check, 
  X,
  SlidersHorizontal,
  Cloud
} from 'lucide-react';
import { AVAILABLE_STUDIO_FORMATS } from './CinemaEditorModal';

interface CinemaManagementViewProps {
  cinemas: CinemaLocation[];
  selectedCity: string;
  onSelectCity: (city: string) => void;
  allCities: string[];
  onAddNew: () => void;
  onEdit: (cinema: CinemaLocation) => void;
  onDelete: (id: string) => void;
  onResetToDefault: () => void;
}

export const CinemaManagementView: React.FC<CinemaManagementViewProps> = ({
  cinemas,
  selectedCity,
  onSelectCity,
  allCities,
  onAddNew,
  onEdit,
  onDelete,
  onResetToDefault,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [cinemaToDelete, setCinemaToDelete] = useState<CinemaLocation | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Cinema counts per city
  const cityCounts = useMemo(() => {
    const map: Record<string, number> = {};
    cinemas.forEach((c) => {
      map[c.city] = (map[c.city] || 0) + 1;
    });
    return map;
  }, [cinemas]);

  // Filtered cinemas in management view respecting selectedCity
  const filteredCinemas = useMemo(() => {
    return cinemas
      .filter((c) => {
        // 1. City Filter (if not 'all')
        if (selectedCity !== 'all') {
          if (c.city.toLowerCase() !== selectedCity.toLowerCase()) {
            return false;
          }
        }

        // 2. Search Query Filter
        if (searchQuery.trim() !== '') {
          const q = searchQuery.toLowerCase();
          const matches =
            c.name.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q) ||
            c.address.toLowerCase().includes(q);
          if (!matches) return false;
        }

        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
  }, [cinemas, searchQuery, selectedCity]);

  // Total stats
  const totalStudios = useMemo(() => {
    return cinemas.reduce((acc, c) => acc + (c.totalStudios || 0), 0);
  }, [cinemas]);

  const uniqueCities = useMemo(() => {
    return new Set(cinemas.map((c) => c.city)).size;
  }, [cinemas]);

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Top Banner & Action Header */}
      <div className="bg-[#10121a] border border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-red-500" />
                Menu Kelola & Edit Data Bioskop
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-700/60 shadow-sm">
                <Cloud className="w-3 h-3 text-emerald-400" />
                Live Sync Aktif
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Kelola bioskop dan harga tiket. Setiap perubahan langsung tersimpan dan otomatis tampil ke seluruh pengguna.
            </p>
          </div>

          {/* Action Buttons: Add Cinema & Reset */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowResetConfirm(true)}
              className="px-3 py-2 bg-[#171922] hover:bg-[#202330] border border-neutral-700 hover:border-neutral-600 text-neutral-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
              title="Kembalikan data ke daftar bioskop awal"
            >
              <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
              <span className="hidden sm:inline">Reset Default</span>
            </button>

            <button
              onClick={onAddNew}
              className="px-4 py-2 bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 border border-red-500/70 text-white rounded-xl text-xs font-bold transition-all shadow-[0_0_15px_rgba(220,38,38,0.4)] flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Bioskop Baru
            </button>
          </div>
        </div>

        {/* Stats Summary Bar */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-3 border-t border-neutral-800/80">
          <div className="bg-[#090b10] border border-neutral-800/70 rounded-xl p-2.5 text-center">
            <div className="text-[11px] text-neutral-400 uppercase font-semibold">Total Bioskop</div>
            <div className="text-sm sm:text-base font-black text-white">{cinemas.length}</div>
          </div>
          <div className="bg-[#090b10] border border-neutral-800/70 rounded-xl p-2.5 text-center">
            <div className="text-[11px] text-neutral-400 uppercase font-semibold">Total Studio</div>
            <div className="text-sm sm:text-base font-black text-red-400">{totalStudios}</div>
          </div>
          <div className="bg-[#090b10] border border-neutral-800/70 rounded-xl p-2.5 text-center">
            <div className="text-[11px] text-neutral-400 uppercase font-semibold">Kota Terdaftar</div>
            <div className="text-sm sm:text-base font-black text-white">{uniqueCities}</div>
          </div>
        </div>

        {/* City Filter & Search Row inside Manager */}
        <div className="space-y-2.5 pt-1">
          {/* City Selector Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#08090e] p-2.5 rounded-xl border border-neutral-800">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-red-500 shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                Pilih Kota yang Ingin Diedit:
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={selectedCity}
                onChange={(e) => onSelectCity(e.target.value)}
                className="flex-1 sm:flex-none bg-[#12141c] border border-neutral-700 hover:border-red-600/70 text-white text-xs font-bold rounded-lg px-3 py-2 sm:py-1.5 focus:outline-none focus:border-red-500 cursor-pointer min-w-0 sm:min-w-[180px] touch-manipulation"
              >
                <option value="all">Semua Kota ({cinemas.length} Bioskop)</option>
                {allCities.map((cityName) => {
                  const count = cityCounts[cityName] || 0;
                  return (
                    <option key={cityName} value={cityName}>
                      {cityName} ({count} Bioskop)
                    </option>
                  );
                })}
              </select>

              {selectedCity !== 'all' && (
                <button
                  type="button"
                  onClick={() => onSelectCity('all')}
                  className="px-2.5 py-2 sm:py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer touch-manipulation"
                  title="Lihat semua kota"
                >
                  Semua
                </button>
              )}
            </div>
          </div>

          {/* Quick Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bioskop yang ingin diedit..."
              className="w-full bg-[#08090d] border border-neutral-700/80 rounded-lg pl-9 pr-8 py-2 text-xs sm:text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* List of Editable Cinemas */}
      {filteredCinemas.length === 0 ? (
        <div className="p-12 text-center bg-[#10121a] border border-neutral-800 rounded-2xl space-y-3">
          <Film className="w-10 h-10 text-neutral-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Tidak ada bioskop ditemukan</h3>
          <p className="text-xs text-neutral-400">
            Coba ubah filter kota atau kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 px-1 flex items-center justify-between">
            <span>Daftar Bioskop ({filteredCinemas.length})</span>
            <span className="text-[11px] text-neutral-500 font-normal">Klik tombol Edit untuk mengubah studio & harga</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {filteredCinemas.map((cinema) => {
              const studioEntries = Object.entries(cinema.studios || {}).filter(
                ([_, count]) => count && count > 0
              );

              return (
                <div
                  key={cinema.id}
                  className="bg-[#10121a] border border-neutral-800 hover:border-neutral-700/80 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors shadow-sm"
                >
                  {/* Left: Cinema Info & Studio Badges */}
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-red-950/70 border border-red-800/60 text-red-400 px-1.5 py-0.5 rounded">
                        {cinema.city}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-white truncate font-display">
                        {cinema.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-neutral-400 truncate">
                      <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                      <span className="truncate">{cinema.address}</span>
                    </div>

                    {/* Studio Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {studioEntries.map(([formatId, count]) => {
                        const fmt = AVAILABLE_STUDIO_FORMATS.find((f) => f.id === formatId);
                        const label = fmt ? fmt.name : formatId.toUpperCase();
                        return (
                          <span
                            key={formatId}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-[#171924] border border-neutral-700 text-neutral-300"
                          >
                            <span>{label}</span>
                            <span className="text-red-400 font-mono font-bold">x{count}</span>
                          </span>
                        );
                      })}
                      <span className="text-[10px] text-neutral-400 ml-1">
                        Total {cinema.totalStudios} Studio
                      </span>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-800/80">
                    <button
                      onClick={() => onEdit(cinema)}
                      className="flex-1 sm:flex-none px-3.5 py-1.5 bg-[#171924] hover:bg-neutral-800 border border-neutral-700 hover:border-red-600/70 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-red-400" />
                      <span>Edit Studio & Harga</span>
                    </button>

                    <button
                      onClick={() => setCinemaToDelete(cinema)}
                      className="p-1.5 bg-neutral-900 hover:bg-red-950/70 border border-neutral-800 hover:border-red-800/80 text-neutral-400 hover:text-red-300 rounded-lg transition-all cursor-pointer"
                      title="Hapus Bioskop"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmation Modal for Reset to Default */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12141c] border border-neutral-700 w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-700/60 flex items-center justify-center text-red-400 mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-white">
                Reset Seluruh Data ke Default?
              </h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Tindakan ini akan mengembalikan seluruh daftar bioskop dan studio ke data awal standar. Perubahan kustom Anda akan direset.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onResetToDefault();
                  setShowResetConfirm(false);
                }}
                className="flex-1 py-2.5 bg-red-700 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-red-950/60 cursor-pointer"
              >
                Ya, Reset Default
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Delete Single Cinema */}
      {cinemaToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12141c] border border-neutral-700 w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-red-950/80 border border-red-700/60 flex items-center justify-center text-red-400 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-black text-white">
                Hapus Bioskop Ini?
              </h3>
              <p className="text-xs text-neutral-300 font-semibold">
                "{cinemaToDelete.name}" — {cinemaToDelete.city}
              </p>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Bioskop ini beserta seluruh studionya akan dihapus dari daftar secara permanen.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setCinemaToDelete(null)}
                className="flex-1 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  onDelete(cinemaToDelete.id);
                  setCinemaToDelete(null);
                }}
                className="flex-1 py-2.5 bg-red-700 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-colors shadow-lg shadow-red-950/60 cursor-pointer"
              >
                Hapus Bioskop
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
