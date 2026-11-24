import React, { useEffect, useState } from 'react';
import { Crosshair, MapPin, Search, X } from 'lucide-react';
import { PRESET_LOCATIONS } from '../data/cleanAirData';
import type { LocationChoice } from '../types/air';

interface LocationSelectorModalProps {
  isOpen: boolean;
  currentLocation: LocationChoice;
  onClose: () => void;
  onSelectLocation: (loc: LocationChoice) => void;
}

export const LocationSelectorModal: React.FC<LocationSelectorModalProps> = ({
  isOpen,
  currentLocation,
  onClose,
  onSelectLocation,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationChoice[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [latInput, setLatInput] = useState(String(currentLocation.latitude));
  const [lonInput, setLonInput] = useState(String(currentLocation.longitude));
  const [customLabel, setCustomLabel] = useState(currentLocation.name);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    setLatInput(currentLocation.latitude.toFixed(4));
    setLonInput(currentLocation.longitude.toFixed(4));
    setCustomLabel(currentLocation.name);
  }, [currentLocation, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError('');
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`);
        const text = await res.text();
        const data = text ? JSON.parse(text) : {};
        if (!res.ok) {
          throw new Error(data.error || 'Search failed');
        }
        setResults(Array.isArray(data.results) ? data.results : []);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Unable to search cities right now.');
      } finally {
        setSearching(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        onSelectLocation({
          name: 'Current location',
          region: `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`,
          country: 'GPS',
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
        });
        onClose();
      },
      () => {
        setGeoLoading(false);
        setGeoError('Location permission denied or unavailable. Search a city or enter coordinates below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latInput);
    const lon = Number(lonInput);
    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setGeoError('Enter valid coordinates: latitude between -90 and 90, longitude between -180 and 180.');
      return;
    }
    onSelectLocation({
      name: customLabel.trim() || 'Custom coordinates',
      region: '',
      country: '',
      latitude: lat,
      longitude: lon,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-[#DCE5DF] dark:border-[#1E3A2D] bg-white dark:bg-[#0B1B15] text-[#0F1F18] dark:text-[#EDF6F0] max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3">
          <div className="w-10 h-1.5 rounded-full bg-[#CBD7D0] dark:bg-[#234133]" />
        </div>

        <div className="flex items-center justify-between px-5 sm:px-6 pt-4 pb-3 border-b border-[#E6EEE9] dark:border-[#182E24]">
          <h2 id="location-modal-title" className="text-lg font-semibold">
            Choose Location
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location selector"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#546B5F] dark:text-[#96B0A1] hover:bg-[#EFF4F1] dark:hover:bg-[#142A20] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* City Search + GPS */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B8175] dark:text-[#7E9B8B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any city or neighborhood..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] placeholder:text-[#738A7E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
              />
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              disabled={geoLoading}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F2F7F4] dark:bg-[#11251D] hover:bg-[#E7F0EA] dark:hover:bg-[#173227] text-sm font-medium text-[#134E35] dark:text-[#8BE0A4] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Crosshair className="w-4 h-4" />
              <span>{geoLoading ? 'Detecting GPS coordinates...' : 'Use my current GPS location'}</span>
            </button>

            {geoError && <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{geoError}</p>}
            {searchError && <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">{searchError}</p>}

            {searching && (
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">Searching Open-Meteo geocoding...</p>
            )}

            {results.length > 0 && (
              <div className="divide-y divide-[#E6EEE9] dark:divide-[#182E24] rounded-xl border border-[#DCE5DF] dark:border-[#1E3A2D] overflow-hidden">
                {results.map((item) => (
                  <button
                    key={`${item.name}-${item.latitude}-${item.longitude}`}
                    type="button"
                    onClick={() => {
                      onSelectLocation(item);
                      onClose();
                    }}
                    className="w-full min-h-[48px] px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-[#F3F8F5] dark:hover:bg-[#132920] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.name}</p>
                      <p className="text-xs text-[#546B5F] dark:text-[#8DA798] truncate">
                        {[item.region, item.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#6B8175] dark:text-[#7E9B8B] tabular-nums shrink-0">
                      {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick-Pick Cities */}
          <div>
            <p className="text-xs font-medium text-[#546B5F] dark:text-[#8DA798] mb-2.5">
              Quick-pick urban &amp; winter smog cities
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_LOCATIONS.map((city) => {
                const isActive =
                  Math.abs(city.latitude - currentLocation.latitude) < 0.01 &&
                  Math.abs(city.longitude - currentLocation.longitude) < 0.01;
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => {
                      onSelectLocation(city);
                      onClose();
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                        : 'border-[#DCE5DF] dark:border-[#1E3A2D] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 opacity-80" />
                      <span className="text-sm font-medium truncate">{city.name}</span>
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        isActive ? 'opacity-85' : 'text-[#546B5F] dark:text-[#8DA798]'
                      }`}
                    >
                      {city.country}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Direct Coordinate Entry */}
          <form onSubmit={handleCustomSubmit} className="pt-4 border-t border-[#E6EEE9] dark:border-[#182E24] space-y-3">
            <p className="text-xs font-medium text-[#546B5F] dark:text-[#8DA798]">
              Or enter exact coordinates
            </p>
            <input
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="Location label (e.g., Indiranagar, Bengaluru)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                inputMode="decimal"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                placeholder="Latitude"
                aria-label="Latitude"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] font-mono text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
              />
              <input
                type="text"
                inputMode="decimal"
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                placeholder="Longitude"
                aria-label="Longitude"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] font-mono text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold transition-colors cursor-pointer"
            >
              Update coordinates
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
