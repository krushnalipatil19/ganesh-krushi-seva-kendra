import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { ShopSettings } from '../types/store';

interface ShopLocationMapProps {
  settings: ShopSettings;
}

interface ResolvedPlace {
  lat: number;
  lng: number;
  displayName: string;
  formattedAddress: string;
}

const DEFAULT_REGIONAL_VIEW = { lat: 20.5937, lng: 78.9629 };

function ShopMarkerLayer({
  mapQuery,
  shopName,
  fallbackAddress,
}: {
  mapQuery: string;
  shopName: string;
  fallbackAddress: string;
}) {
  const map = useMap();
  const placesLibrary = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [resolved, setResolved] = useState<ResolvedPlace | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<void> } | null>(null);

  useEffect(() => {
    if (!map || !placesLibrary) return;
    const trimmedQuery = mapQuery.trim();
    if (!trimmedQuery) return;
    if (lastFetchedKeyRef.current === trimmedQuery) return;

    let cancelled = false;

    const runSearch = async () => {
      try {
        const { places } = await placesLibrary.Place.searchByText({
          textQuery: trimmedQuery,
          fields: ['displayName', 'location', 'formattedAddress'],
          region: 'in',
          language: 'en',
          maxResultCount: 1,
        });
        if (cancelled) return;

        lastFetchedKeyRef.current = trimmedQuery;
        const first = places?.[0];
        if (first?.location) {
          const lat = first.location.lat();
          const lng = first.location.lng();
          setResolved({
            lat,
            lng,
            displayName: first.displayName || shopName,
            formattedAddress: first.formattedAddress || fallbackAddress,
          });
          setLookupError(null);
          map.setCenter({ lat, lng });
          map.setZoom(14);
        } else {
          setLookupError('Location pin could not be loaded automatically. Use Directions below.');
        }
      } catch (err: unknown) {
        if (cancelled) return;
        lastFetchedKeyRef.current = trimmedQuery;
        const message = err instanceof Error ? err.message : String(err);
        if (
          message.includes('RESOURCE_EXHAUSTED') ||
          message.includes('OVER_QUERY_LIMIT') ||
          message.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setLookupError('Unable to locate map pin right now. Please open Google Maps directly.');
      }
    };

    if (inFlightRef.current?.key === trimmedQuery) {
      return;
    }

    const promise = runSearch().finally(() => {
      if (inFlightRef.current?.key === trimmedQuery) {
        inFlightRef.current = null;
      }
    });
    inFlightRef.current = { key: trimmedQuery, promise };

    return () => {
      cancelled = true;
    };
  }, [map, placesLibrary, mapQuery, shopName, fallbackAddress]);

  return (
    <>
      {resolved && (
        <AdvancedMarker
          ref={markerRef}
          position={{ lat: resolved.lat, lng: resolved.lng }}
          title={shopName}
          onClick={() => setInfoOpen(true)}
        >
          <Pin background="#1F4E35" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}
      {resolved && marker && infoOpen && (
        <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 max-w-[220px] text-[#1A231C]">
            <p className="font-semibold text-sm leading-snug">{shopName}</p>
            <p className="text-xs text-[#566159] mt-1">{resolved.formattedAddress}</p>
          </div>
        </InfoWindow>
      )}
      {lookupError && (
        <div className="absolute bottom-3 left-3 right-3 bg-[#FFFFFF]/95 border border-[#DFE3DA] rounded-md px-3 py-2 text-xs text-[#566159] shadow-sm">
          {lookupError}
        </div>
      )}
    </>
  );
}

export function ShopLocationMap({ settings }: ShopLocationMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [mapQuotaFailed, setMapQuotaFailed] = useState(false);

  useEffect(() => {
    const handler = () => setMapQuotaFailed(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  const encodedQuery = encodeURIComponent(settings.mapQuery || settings.address);
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`;
  const openMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;

  return (
    <div className="flex flex-col h-full">
      <div className="relative w-full h-[360px] sm:h-[420px] rounded-lg overflow-hidden border border-[#DFE3DA] bg-[#EFF2EC]">
        {apiKey && !mapQuotaFailed ? (
          <APIProvider apiKey={apiKey} language="en" region="IN">
            <GoogleMap
              defaultCenter={DEFAULT_REGIONAL_VIEW}
              defaultZoom={5}
              mapId="DEMO_MAP_ID"
              gestureHandling="cooperative"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
            >
              <ShopMarkerLayer
                mapQuery={settings.mapQuery}
                shopName={settings.shopName}
                fallbackAddress={settings.address}
              />
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EFF2EC]">
            <MapPin className="w-10 h-10 text-[#1F4E35] mb-3" strokeWidth={1.6} />
            <h3 className="text-base font-semibold text-[#1A231C]">{settings.shopName}</h3>
            <p className="text-sm text-[#566159] mt-1 max-w-sm">{settings.address}</p>
            <p className="text-xs text-[#566159] mt-1">{settings.marathiAddress}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1F4E35] rounded-md hover:bg-[#163B27] transition-colors"
              >
                <Navigation className="w-4 h-4" />
                <span>Get Directions</span>
              </a>
              <a
                href={openMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1A231C] bg-[#FFFFFF] border border-[#DFE3DA] rounded-md hover:bg-[#F8F9F6] transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open in Google Maps</span>
              </a>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#566159]">
          Showing area for {settings.address}
        </p>
        <div className="flex items-center gap-4 text-sm font-medium">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#1F4E35] hover:underline whitespace-nowrap"
          >
            <Navigation className="w-4 h-4" />
            <span>Navigate with Google Maps</span>
          </a>
          <a
            href={openMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#566159] hover:text-[#1A231C] hover:underline whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View larger map</span>
          </a>
        </div>
      </div>
    </div>
  );
}
