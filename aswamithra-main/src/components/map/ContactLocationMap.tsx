import React, { useMemo } from "react";

interface ContactLocationMapProps {
  latitude: number;
  longitude: number;
  label?: string;
  height?: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const ContactLocationMap: React.FC<ContactLocationMapProps> = ({
  latitude,
  longitude,
  label = "Office Location",
  height = "260px",
}) => {
  const lat = clamp(Number(latitude || 0), -90, 90);
  const lng = clamp(Number(longitude || 0), -180, 180);

  const embedUrl = useMemo(() => {
    const deltaLng = 0.12;
    const deltaLat = 0.08;
    const left = lng - deltaLng;
    const right = lng + deltaLng;
    const top = lat + deltaLat;
    const bottom = lat - deltaLat;
    const bbox = `${left},${bottom},${right},${top}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lng}`;
  }, [lat, lng]);

  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div className="w-full rounded-xl border border-gray-200 bg-white overflow-hidden">
      <iframe
        title={label}
        src={embedUrl}
        width="100%"
        height={height}
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="px-3 py-2 text-xs text-gray-500 flex items-center justify-between gap-2 border-t border-gray-100">
        <span>
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline"
        >
          Open in Google Maps
        </a>
      </div>
    </div>
  );
};

export default ContactLocationMap;
