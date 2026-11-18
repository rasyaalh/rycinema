import React, { useState, useEffect, useRef } from 'react';
import { CinemaLocation, StudioPricing } from '../data/cinemaData';
import { 
  X, 
  Plus, 
  Trash2, 
  Film, 
  MapPin, 
  Building2, 
  Check, 
  AlertCircle,
  Save,
  Tag
} from 'lucide-react';

export const AVAILABLE_STUDIO_FORMATS = [
  { id: 'imax', name: 'IMAX', activeBadge: 'bg-blue-600/30 text-blue-300 border-blue-500/50' },
  { id: 'screenx', name: 'ScreenX', activeBadge: 'bg-rose-600/30 text-rose-300 border-rose-500/50' },
  { id: 'fourdx', name: '4DX', activeBadge: 'bg-emerald-600/30 text-emerald-300 border-emerald-500/50' },
  { id: 'diamond', name: 'Diamond Studio', activeBadge: 'bg-cyan-600/30 text-cyan-300 border-cyan-500/50' },
  { id: 'gold', name: 'Gold Studio', activeBadge: 'bg-amber-600/30 text-amber-300 border-amber-500/50' },
  { id: 'silver', name: 'Silver Studio', activeBadge: 'bg-neutral-700/50 text-neutral-300 border-neutral-600' },
];

interface CinemaEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (cinema: CinemaLocation) => void;
  initialCinema: CinemaLocation | null; // null means create new
  existingCities: string[];
  defaultCity?: string;
}

export const CinemaEditorModal: React.FC<CinemaEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialCinema,
  existingCities,
  defaultCity,
}) => {
  const isEditing = Boolean(initialCinema);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [studios, setStudios] = useState<Record<string, number>>({});
  const [pricing, setPricing] = useState<Record<string, { weekday: number; friday: number; weekend: number }>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedFormatToAdd, setSelectedFormatToAdd] = useState('');

  // Track modal open state transitions to only initialize when opening
  const prevOpenRef = useRef(false);

  // Sync form fields ONLY when modal transitions from closed to open
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      if (initialCinema) {
        setName(initialCinema.name || '');
        setCity(initialCinema.city || '');
        setAddress(initialCinema.address || '');

        // Copy active studios
        const currentStudios: Record<string, number> = {};
        Object.entries(initialCinema.studios || {}).forEach(([key, val]) => {
          if (typeof val === 'number' && val > 0) {
            currentStudios[key] = val;
          }
        });
        if (Object.keys(currentStudios).length === 0) {
          currentStudios.silver = 4;
        }
        setStudios(currentStudios);

        // Copy active pricing or initialize default 0
        const currentPricing: Record<string, { weekday: number; friday: number; weekend: number }> = {};
        Object.keys(currentStudios).forEach((fmtId) => {
          const p = initialCinema.pricing?.[fmtId];
          currentPricing[fmtId] = {
            weekday: p?.weekday ?? 0,
            friday: p?.friday ?? 0,
            weekend: p?.weekend ?? 0,
          };
        });
        setPricing(currentPricing);
      } else {
        setName('');
        setCity(defaultCity || existingCities[0] || 'Jakarta');
        setAddress('');
        // Default new cinema with 4 Silver Studios at Rp 0
        setStudios({ silver: 4 });
        setPricing({
          silver: { weekday: 0, friday: 0, weekend: 0 },
        });
      }
      setErrorMsg('');
      setSelectedFormatToAdd('');
    }
    prevOpenRef.current = isOpen;
  }, [isOpen, initialCinema, defaultCity, existingCities]);

  if (!isOpen) return null;

  // Formats that are not yet added to this cinema
  const availableToAdd = AVAILABLE_STUDIO_FORMATS.filter(
    (fmt) => !studios[fmt.id] || studios[fmt.id] <= 0
  );

  const handleAddStudioFormat = (formatId: string) => {
    if (!formatId) return;
    setStudios((prev) => ({
      ...prev,
      [formatId]: 1, // initial count is 1
    }));
    setPricing((prev) => ({
      ...prev,
      [formatId]: prev[formatId] || { weekday: 0, friday: 0, weekend: 0 },
    }));
    setSelectedFormatToAdd('');
    setErrorMsg('');
  };

  const handleUpdateStudioCount = (formatId: string, count: number) => {
    if (count <= 0) {
      handleRemoveStudioFormat(formatId);
    } else {
      setStudios((prev) => ({
        ...prev,
        [formatId]: count,
      }));
      setErrorMsg('');
    }
  };

  const handleRemoveStudioFormat = (formatId: string) => {
    setStudios((prev) => {
      const copy = { ...prev };
      delete copy[formatId];
      return copy;
    });
    setPricing((prev) => {
      const copy = { ...prev };
      delete copy[formatId];
      return copy;
    });
  };

  const handleUpdateStudioPrice = (
    formatId: string,
    tier: 'weekday' | 'friday' | 'weekend',
    val: number
  ) => {
    setPricing((prev) => {
      const existing = prev[formatId] || { weekday: 0, friday: 0, weekend: 0 };
      return {
        ...prev,
        [formatId]: {
          ...existing,
          [tier]: isNaN(val) ? 0 : Math.max(0, val),
        },
      };
    });
  };

  const totalStudiosCount = Object.values(studios).reduce(
    (acc, curr) => acc + (typeof curr === 'number' ? curr : 0),
    0
  );

  const executeSave = () => {
    if (!name.trim()) {
      setErrorMsg('Nama bioskop wajib diisi.');
      return;
    }
    if (!city.trim()) {
      setErrorMsg('Kota bioskop wajib diisi.');
      return;
    }
    if (totalStudiosCount <= 0) {
      setErrorMsg('Bioskop harus memiliki minimal 1 studio.');
      return;
    }

    const cleanStudios: Record<string, number> = {};
    Object.entries(studios).forEach(([k, v]) => {
      if (typeof v === 'number' && v > 0) {
        cleanStudios[k] = v;
      }
    });

    const cleanPricing: Record<string, StudioPricing> = {};
    Object.keys(cleanStudios).forEach((fmtId) => {
      const p = pricing[fmtId] || { weekday: 0, friday: 0, weekend: 0 };
      cleanPricing[fmtId] = {
        weekday: typeof p.weekday === 'number' ? p.weekday : 0,
        friday: typeof p.friday === 'number' ? p.friday : 0,
        weekend: typeof p.weekend === 'number' ? p.weekend : 0,
      };
    });

    const finalTotal = Object.values(cleanStudios).reduce((acc, curr) => acc + curr, 0);

    const newOrUpdatedCinema: CinemaLocation = {
      id: initialCinema?.id ? initialCinema.id : `ryc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name: name.trim(),
      city: city.trim(),
      address: address.trim() || `${name.trim()}, ${city.trim()}`,
      studios: cleanStudios,
      pricing: cleanPricing,
      totalStudios: finalTotal,
    };

    onSave(newOrUpdatedCinema);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSave();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div 
        className="bg-[#0f1118] border border-neutral-700 w-full max-w-xl rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header - Always Fixed at Top */}
        <div className="bg-gradient-to-r from-red-950/70 via-[#181a24] to-[#0f1118] p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-white shadow-[0_0_15px_rgba(220,38,38,0.5)] border border-red-500/40">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white tracking-wide">
                {isEditing ? 'Edit Data Bioskop' : 'Tambah Bioskop Baru'}
              </h3>
              <p className="text-xs text-neutral-400">
                {isEditing ? `Mengubah data & harga ${initialCinema?.name}` : 'Masukkan data bioskop, studio & harga tiket'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Save button in header */}
            <button
              type="button"
              onClick={executeSave}
              className="px-3 py-1.5 bg-red-700 hover:bg-red-600 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center gap-1.5 active:scale-95"
              title="Simpan Perubahan Sekarang"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Simpan</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              title="Tutup formulir"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <form 
          id="cinema-editor-form" 
          onSubmit={handleSubmit} 
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs sm:text-sm"
        >
          {errorMsg && (
            <div className="p-3 bg-red-950/70 border border-red-800 rounded-xl text-red-200 text-xs flex items-center gap-2 animate-shake">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Nama Bioskop */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-red-500" />
              Nama Lokasi Bioskop <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Contoh: Grand Indonesia RyC, Sun Plaza RyC..."
              className="w-full bg-[#080a0f] border border-neutral-700 rounded-lg px-3.5 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 text-xs sm:text-sm"
            />
          </div>

          {/* Kota Bioskop & Alamat */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-red-500" />
                Kota <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                list="city-options"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Pilih atau ketik kota..."
                className="w-full bg-[#080a0f] border border-neutral-700 rounded-lg px-3.5 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 text-xs sm:text-sm font-semibold"
              />
              <datalist id="city-options">
                {existingCities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            {/* Alamat / Mall */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                Alamat / Keterangan Mall
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Contoh: Lantai 8 East Mall, Jl. MH Thamrin..."
                className="w-full bg-[#080a0f] border border-neutral-700 rounded-lg px-3.5 py-2 text-white placeholder:text-neutral-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* Studio Management Section with Pricing */}
          <div className="pt-2 border-t border-neutral-800 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-red-400">
                  Daftar Jenis Studio & Harga Tiket
                </div>
                <div className="text-[11px] text-neutral-400">
                  Total Studio: <span className="font-bold text-white text-xs">{totalStudiosCount} Studio</span>
                </div>
              </div>

              {/* Tambah Studio Dropdown */}
              {availableToAdd.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedFormatToAdd}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddStudioFormat(e.target.value);
                      }
                    }}
                    className="bg-[#161822] border border-red-700/60 rounded-lg px-2.5 py-1 text-xs font-bold text-red-300 focus:outline-none focus:border-red-500 cursor-pointer"
                  >
                    <option value="">+ Tambah Jenis Studio</option>
                    {availableToAdd.map((fmt) => (
                      <option key={fmt.id} value={fmt.id}>
                        + {fmt.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* List of active studios with Pricing inputs */}
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {AVAILABLE_STUDIO_FORMATS.filter((fmt) => Boolean(studios[fmt.id] && studios[fmt.id] > 0)).length === 0 ? (
                <div className="p-4 text-center border border-dashed border-neutral-800 rounded-xl text-neutral-400 text-xs">
                  Belum ada studio yang ditambahkan. Silakan pilih jenis studio di tombol atas.
                </div>
              ) : (
                AVAILABLE_STUDIO_FORMATS.filter((fmt) => Boolean(studios[fmt.id] && studios[fmt.id] > 0)).map((fmt) => {
                  const count = studios[fmt.id] || 0;
                  const currentP = pricing[fmt.id] || { weekday: 0, friday: 0, weekend: 0 };

                  return (
                    <div
                      key={fmt.id}
                      className="bg-[#141722] border border-neutral-800 p-3 rounded-xl hover:border-neutral-700 transition-colors space-y-2.5"
                    >
                      {/* Top Bar: Studio Name Badge & Stepper Quantity */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${fmt.activeBadge}`}>
                            {fmt.name}
                          </span>
                        </div>

                        {/* Studio Quantity Stepper & Delete */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center bg-[#090b10] border border-neutral-700 rounded-lg overflow-hidden shadow-inner">
                            <button
                              type="button"
                              onClick={() => handleUpdateStudioCount(fmt.id, count - 1)}
                              className="w-8 h-8 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-neutral-800 font-bold transition-colors select-none touch-manipulation active:bg-neutral-700 cursor-pointer"
                              title="Kurangi jumlah studio (0 = hapus studio)"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="0"
                              max="50"
                              value={count}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val)) {
                                  handleUpdateStudioCount(fmt.id, val);
                                }
                              }}
                              className="w-9 text-center bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateStudioCount(fmt.id, count + 1)}
                              className="w-8 h-8 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-neutral-800 font-bold transition-colors select-none touch-manipulation active:bg-neutral-700 cursor-pointer"
                              title="Tambah jumlah studio"
                            >
                              +
                            </button>
                          </div>

                          {/* Explicit Red Remove Studio Button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveStudioFormat(fmt.id)}
                            className="px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-bold text-red-300 hover:text-white bg-red-950/60 hover:bg-red-800 border border-red-700/60 rounded-lg transition-all touch-manipulation active:scale-95 cursor-pointer shadow-sm"
                            title={`Hapus format ${fmt.name} dari bioskop ini`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>

                      {/* Pricing Inputs: 3 Columns for Mon-Thu, Friday, Sat-Sun */}
                      <div className="bg-[#0c0e15] border border-neutral-800/80 rounded-lg p-2.5 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                          <Tag className="w-3 h-3 text-red-500" />
                          <span>Harga Tiket {fmt.name}:</span>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {/* 1. Mon-Thu */}
                          <div className="space-y-1">
                            <label className="text-[10px] text-neutral-400 block font-semibold truncate">
                              Mon-Thu (Rp)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="5000"
                              value={currentP.weekday === 0 ? '' : currentP.weekday}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                handleUpdateStudioPrice(fmt.id, 'weekday', isNaN(val) ? 0 : val);
                              }}
                              placeholder="0"
                              className="w-full bg-[#141722] border border-neutral-700/80 rounded px-2 py-1 text-white text-xs font-mono font-bold focus:outline-none focus:border-red-500 placeholder:text-neutral-500"
                            />
                          </div>

                          {/* 2. Friday */}
                          <div className="space-y-1">
                            <label className="text-[10px] text-neutral-400 block font-semibold truncate">
                              Friday (Rp)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="5000"
                              value={currentP.friday === 0 ? '' : currentP.friday}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                handleUpdateStudioPrice(fmt.id, 'friday', isNaN(val) ? 0 : val);
                              }}
                              placeholder="0"
                              className="w-full bg-[#141722] border border-neutral-700/80 rounded px-2 py-1 text-white text-xs font-mono font-bold focus:outline-none focus:border-red-500 placeholder:text-neutral-500"
                            />
                          </div>

                          {/* 3. Sat-Sun */}
                          <div className="space-y-1">
                            <label className="text-[10px] text-neutral-400 block font-semibold truncate">
                              Sat-Sun (Rp)
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="5000"
                              value={currentP.weekend === 0 ? '' : currentP.weekend}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                handleUpdateStudioPrice(fmt.id, 'weekend', isNaN(val) ? 0 : val);
                              }}
                              placeholder="0"
                              className="w-full bg-[#141722] border border-neutral-700/80 rounded px-2 py-1 text-white text-xs font-mono font-bold focus:outline-none focus:border-red-500 placeholder:text-neutral-500"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </form>

        {/* Sticky/Fixed Footer - ALWAYS VISIBLE AT BOTTOM */}
        <div className="p-3.5 sm:p-4 bg-[#0a0c11] border-t border-neutral-800 flex items-center justify-between shrink-0 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <div className="text-xs text-neutral-400 flex items-center gap-1.5 sm:gap-2">
            <span className="hidden xs:inline">Total Studio:</span>
            <span className="text-white font-bold font-mono bg-neutral-800 px-2 py-0.5 rounded text-xs">
              {totalStudiosCount} Studio
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 sm:px-4 py-2 bg-neutral-800 hover:bg-neutral-700 active:bg-neutral-600 text-neutral-300 hover:text-white rounded-lg text-xs font-bold transition-colors touch-manipulation"
            >
              Batal
            </button>
            <button
              type="submit"
              form="cinema-editor-form"
              className="px-4 sm:px-5 py-2 bg-gradient-to-r from-red-700 via-red-600 to-red-700 hover:from-red-600 hover:to-red-500 border border-red-500/80 text-white rounded-lg text-xs font-bold shadow-[0_0_15px_rgba(220,38,38,0.5)] transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer touch-manipulation"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isEditing ? 'Simpan' : 'Tambah'}</span>
              <span className="hidden sm:inline">{isEditing ? 'Perubahan' : 'Bioskop'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
