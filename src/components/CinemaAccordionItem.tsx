import React, { useState } from 'react';
import { CinemaLocation, formatRupiahPrice, StudioPricing } from '../data/cinemaData';
import { MapPin, ChevronDown, Edit3 } from 'lucide-react';

interface CinemaAccordionItemProps {
  cinema: CinemaLocation;
  onEdit?: (cinema: CinemaLocation) => void;
}

interface NumberedStudio {
  id: string;
  name: string;
  numberingText: string;
  colorDot: string;
  cardBg: string;
  cardBorder: string;
  textColor: string;
  pricing?: StudioPricing;
}

export const CinemaAccordionItem: React.FC<CinemaAccordionItemProps> = ({ cinema, onEdit }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedPriceStudioIds, setExpandedPriceStudioIds] = useState<string[]>([]);
  const { studios } = cinema;

  const togglePrice = (id: string) => {
    setExpandedPriceStudioIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Calculate sequential studio numbers starting from 1
  // Priority order: imax -> screenx -> fourdx -> diamond -> gold -> silver
  // Numbering uses comma format: e.g. Studio 1, 2, 3 instead of 1-3
  const numberedStudios: NumberedStudio[] = React.useMemo(() => {
    const priorityList = [
      {
        id: 'imax',
        name: 'IMAX',
        dot: 'bg-blue-400',
        bg: 'bg-blue-950/40',
        border: 'border-blue-900/60',
        textColor: 'text-blue-200'
      },
      {
        id: 'screenx',
        name: 'ScreenX',
        dot: 'bg-rose-400',
        bg: 'bg-rose-950/40',
        border: 'border-rose-900/60',
        textColor: 'text-rose-200'
      },
      {
        id: 'fourdx',
        name: '4DX',
        dot: 'bg-emerald-400',
        bg: 'bg-emerald-950/40',
        border: 'border-emerald-900/60',
        textColor: 'text-emerald-200'
      },
      {
        id: 'diamond',
        name: 'Diamond Studio',
        dot: 'bg-cyan-400',
        bg: 'bg-cyan-950/40',
        border: 'border-cyan-900/60',
        textColor: 'text-cyan-200'
      },
      {
        id: 'gold',
        name: 'Gold Studio',
        dot: 'bg-amber-400',
        bg: 'bg-amber-950/40',
        border: 'border-amber-900/60',
        textColor: 'text-amber-200'
      },
      {
        id: 'silver',
        name: 'Silver Studio',
        dot: 'bg-neutral-400',
        bg: 'bg-neutral-900/80',
        border: 'border-neutral-700/60',
        textColor: 'text-neutral-200'
      }
    ];

    let currentNumber = 1;
    const result: NumberedStudio[] = [];

    for (const item of priorityList) {
      const count = (studios as Record<string, number | undefined>)[item.id] || 0;
      if (count > 0) {
        // Generate comma-separated numbers: e.g. Studio 1 or Studio 1, 2, 3
        const nums = Array.from({ length: count }, (_, i) => currentNumber + i);
        const numberLabel = `Studio ${nums.join(', ')}`;
        currentNumber += count;

        result.push({
          id: item.id,
          name: item.name,
          numberingText: numberLabel,
          colorDot: item.dot,
          cardBg: item.bg,
          cardBorder: item.border,
          textColor: item.textColor
        });
      }
    }

    return result;
  }, [studios]);

  return (
    <div className="bg-[#12141c] border border-neutral-800 hover:border-neutral-700/80 rounded-xl overflow-hidden transition-all shadow-sm">
      {/* Header Row (Clickable to expand) */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="p-3.5 sm:p-5 flex items-center justify-between gap-3 sm:gap-4 cursor-pointer select-none group hover:bg-[#161924] active:bg-[#141720] transition-colors touch-manipulation"
      >
        {/* Cinema details ONLY - no studio badges before opening */}
        <div className="min-w-0 flex-1">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-red-500 block mb-0.5">
            {cinema.city}
          </span>

          <h3 className="text-sm sm:text-lg font-bold text-white group-hover:text-red-400 transition-colors truncate font-display">
            {cinema.name}
          </h3>

          <div className="flex items-start gap-1.5 text-[11px] sm:text-xs text-neutral-400 mt-1 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0 mt-0.5" />
            <span className="truncate">{cinema.address}</span>
          </div>
        </div>

        {/* Right side: Stemless Chevron Down Arrow to expand/collapse studios */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-neutral-900 border border-neutral-700/70 group-hover:border-red-600/60 active:scale-95 flex items-center justify-center text-neutral-400 group-hover:text-white transition-all shadow-inner touch-manipulation"
            aria-label={isOpen ? 'Tutup daftar studio' : 'Buka daftar studio'}
          >
            {/* Panah kebawah tanpa batang (Chevron Down) */}
            <ChevronDown
              className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-300 ${
                isOpen ? 'rotate-180 text-red-500' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Collapsible Content - Expanding Downward with Studio name on Left & Studio Numbers on Right */}
      {isOpen && (
        <div className="px-3.5 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-neutral-800/80 bg-[#0d0f15] space-y-2.5 sm:space-y-3 animate-fadeIn">
          <div className="text-[10px] sm:text-[11px] uppercase font-bold tracking-wider text-neutral-400">
            Daftar Studio di {cinema.name}:
          </div>

          {/* Sequential numbered studio rows with expandable price row */}
          <div className="flex flex-col gap-2">
            {numberedStudios.map((st) => {
              const isPriceExpanded = expandedPriceStudioIds.includes(st.id);
              const priceData = cinema.pricing?.[st.id] || { weekday: 0, friday: 0, weekend: 0 };
              const monThuPrice = formatRupiahPrice(priceData.weekday);
              const fridayPrice = formatRupiahPrice(priceData.friday);
              const satSunPrice = formatRupiahPrice(priceData.weekend);

              return (
                <div
                  key={st.id}
                  className={`rounded-lg ${st.cardBg} border ${st.cardBorder} transition-all overflow-hidden`}
                >
                  {/* Row 1: Studio Name on Left, Studio Number + Chevron Down on Right */}
                  <div
                    onClick={() => togglePrice(st.id)}
                    className="flex items-center justify-between py-2.5 px-3 sm:px-3.5 cursor-pointer hover:bg-white/[0.04] active:bg-white/[0.08] select-none transition-colors group/studio touch-manipulation min-h-[42px]"
                    title="Klik untuk membuka rincian harga tiket studio ini"
                  >
                    {/* Left: Studio Type name with color dot */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full ${st.colorDot} shrink-0`} />
                      <span className={`text-xs font-bold ${st.textColor} tracking-wide truncate`}>
                        {st.name}
                      </span>
                    </div>

                    {/* Right: Studio numbers mentok di kanan + Chevron Down tanpa batang */}
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-2">
                      <span className="text-xs font-bold text-white font-mono">
                        {st.numberingText}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-neutral-400 group-hover/studio:text-white transition-transform duration-200 shrink-0 ${
                          isPriceExpanded ? 'rotate-180 text-red-500' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Row 2: Pricing Row (Mon-Thu mentok kiri, Friday pas ditengah, Sat-Sun mentok kanan) */}
                  {isPriceExpanded && (
                    <div className="px-2.5 sm:px-3.5 pb-2.5 pt-2 border-t border-neutral-700/50 bg-black/40 animate-fadeIn">
                      <div className="grid grid-cols-3 items-center gap-1 text-[10px] sm:text-xs text-neutral-400 font-mono">
                        {/* Mon-Thu: Mentok Kiri */}
                        <div className="text-left truncate">
                          <span className="font-sans text-[9px] sm:text-[11px] block xs:inline mr-1 text-neutral-400">Mon-Thu:</span>
                          <span className="font-medium text-neutral-400">{monThuPrice}</span>
                        </div>

                        {/* Friday: Pas di Tengah */}
                        <div className="text-center truncate">
                          <span className="font-sans text-[9px] sm:text-[11px] block xs:inline mr-1 text-neutral-400">Friday:</span>
                          <span className="font-medium text-neutral-400">{fridayPrice}</span>
                        </div>

                        {/* Sat-Sun: Mentok Kanan */}
                        <div className="text-right truncate">
                          <span className="font-sans text-[9px] sm:text-[11px] block xs:inline mr-1 text-neutral-400">Sat-Sun:</span>
                          <span className="font-medium text-neutral-400">{satSunPrice}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Edit shortcut if onEdit is passed */}
          {onEdit && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onEdit(cinema)}
                className="text-[11px] text-neutral-400 hover:text-white hover:bg-neutral-800/80 px-2.5 py-1 rounded-lg border border-neutral-700/60 hover:border-red-600/60 flex items-center gap-1.5 transition-colors"
                title="Edit nama bioskop, lokasi, atau jumlah studio"
              >
                <Edit3 className="w-3 h-3 text-red-500" />
                <span>Edit Bioskop Ini</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
