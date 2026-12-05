import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../api/axiosClient';

const CATEGORY_TINTS = {
  NT01: { band: '#0052cc', soft: '#e8f1ff', label: 'Giảm đau · Hạ sốt' },
  NT02: { band: '#0369a1', soft: '#e0f2fe', label: 'Kháng sinh' },
  NT03: { band: '#1d4ed8', soft: '#eff6ff', label: 'Tim mạch' },
  NT04: { band: '#0e8a4d', soft: '#eefaf3', label: 'Tiêu hóa' },
  NT05: { band: '#0284c7', soft: '#f0f9ff', label: 'Hô hấp' },
  NT06: { band: '#0f766e', soft: '#f0fdfa', label: 'Vitamin' },
  NT07: { band: '#2563eb', soft: '#eef2ff', label: 'Da liễu' },
  NT08: { band: '#0369a1', soft: '#ecfeff', label: 'Nhãn khoa' },
};

function MedicinePackshotSvg({ code, name, unit, categoryCode, isPrescription }) {
  const palette = CATEGORY_TINTS[categoryCode] || CATEGORY_TINTS.NT01;
  const shortCode = code || 'RX';
  const unitLower = (unit || '').toLowerCase();
  const isBottle = unitLower.includes('lọ') || unitLower.includes('chai') || unitLower.includes('bình');
  const isTube = unitLower.includes('tuýp');
  const isBlister = unitLower.includes('vỉ');

  return (
    <svg
      viewBox="0 0 220 170"
      className="h-full w-full select-none"
      role="img"
      aria-label={name || 'Minh họa sản phẩm thuốc'}
    >
      <rect width="220" height="170" fill="#f8fafc" />
      <ellipse cx="110" cy="144" rx="56" ry="8" fill="rgba(15, 23, 42, 0.06)" />

      {isBottle ? (
        <g transform="translate(76, 26)">
          <rect x="20" y="0" width="28" height="14" rx="3" fill="#cbd5e1" />
          <rect x="16" y="13" width="36" height="8" rx="2" fill={palette.band} />
          <rect x="6" y="21" width="56" height="92" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="6" y="42" width="56" height="46" fill={palette.soft} />
          <rect x="6" y="42" width="56" height="6" fill={palette.band} />
          <text
            x="34"
            y="66"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#0f172a"
          >
            {shortCode}
          </text>
          <text x="34" y="80" textAnchor="middle" fontSize="8.5" fill="#475569">
            {unit}
          </text>
        </g>
      ) : isTube ? (
        <g transform="translate(46, 52)">
          <rect x="0" y="18" width="16" height="28" rx="2" fill="#cbd5e1" />
          <path d="M16 14 L112 8 L122 14 L122 50 L112 56 L16 50 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="26" y="15" width="72" height="34" fill={palette.soft} />
          <rect x="26" y="15" width="10" height="34" fill={palette.band} />
          <text
            x="70"
            y="34"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#0f172a"
          >
            {shortCode}
          </text>
          <text x="70" y="45" textAnchor="middle" fontSize="8" fill="#475569">
            {unit}
          </text>
        </g>
      ) : isBlister ? (
        <g transform="translate(50, 34)">
          <rect x="0" y="0" width="120" height="98" rx="8" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" />
          <rect x="6" y="6" width="108" height="86" rx="5" fill="#f8fafc" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2].map((row) => (
              <ellipse
                key={`${col}-${row}`}
                cx={24 + col * 24}
                cy={24 + row * 24}
                rx="8"
                ry="6"
                fill="#ffffff"
                stroke={palette.band}
                strokeWidth="1.3"
              />
            )),
          )}
          <rect x="14" y="76" width="92" height="12" rx="3" fill={palette.soft} />
          <text
            x="60"
            y="85"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill={palette.band}
          >
            {shortCode}
          </text>
        </g>
      ) : (
        <g transform="translate(46, 34)">
          <rect x="6" y="10" width="118" height="88" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
          <path d="M124 10 L134 18 L134 92 L124 98 Z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.2" />
          <rect x="6" y="10" width="118" height="22" rx="8" fill={palette.band} />
          <rect x="6" y="24" width="118" height="8" fill={palette.band} />
          <rect x="16" y="44" width="66" height="10" rx="2" fill={palette.soft} />
          <text
            x="16"
            y="72"
            fontSize="13"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            fill="#0f172a"
          >
            {shortCode}
          </text>
          <text x="16" y="86" fontSize="9.5" fill="#64748b">
            {unit || 'Hộp'}
          </text>
          <g transform="translate(96, 52)">
            <rect width="18" height="18" rx="4" fill={isPrescription ? '#fef2f2' : '#eefaf3'} />
            <path
              d="M9 4.5 V13.5 M4.5 9 H13.5"
              stroke={isPrescription ? '#dc2626' : '#0e8a4d'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}
    </svg>
  );
}

export function MedicineImage({
  imageUrl,
  code,
  name,
  unit,
  categoryCode,
  isPrescription,
  className = '',
}) {
  const resolved = resolveMediaUrl(imageUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div className={`overflow-hidden bg-[#f8fafc] ${className}`}>
        <MedicinePackshotSvg
          code={code}
          name={name}
          unit={unit}
          categoryCode={categoryCode}
          isPrescription={isPrescription}
        />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#f8fafc] ${className}`}>
      <img
        src={resolved}
        alt={name || 'Ảnh thuốc'}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain p-2"
      />
    </div>
  );
}
