import { Link } from 'react-router-dom';

export function BrandMark({ to = '/', inverted = false, showTagline = true }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 focus-visible:rounded-lg">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="9"
          fill={inverted ? '#ffffff' : '#0052cc'}
        />
        <path
          d="M15.5 9.5C15.5 8.94772 15.9477 8.5 16.5 8.5H19.5C20.0523 8.5 20.5 8.94772 20.5 9.5V15.5H26.5C27.0523 15.5 27.5 15.9477 27.5 16.5V19.5C27.5 20.0523 27.0523 20.5 26.5 20.5H20.5V26.5C20.5 27.0523 20.0523 27.5 19.5 27.5H16.5C15.9477 27.5 15.5 27.0523 15.5 26.5V20.5H9.5C8.94772 20.5 8.5 20.0523 8.5 19.5V16.5C8.5 15.9477 8.94772 15.5 9.5 15.5H15.5V9.5Z"
          fill={inverted ? '#0052cc' : '#ffffff'}
        />
        <circle cx="25.5" cy="10.5" r="3" fill="#0e8a4d" />
      </svg>
      <div className="flex flex-col">
        <span
          className={`text-[18px] leading-none font-semibold tracking-[-0.02em] ${
            inverted ? 'text-white' : 'text-[#0047b3]'
          }`}
        >
          Pharmacity
        </span>
        {showTagline && (
          <span
            className={`mt-1 text-[11px] leading-none font-normal ${
              inverted ? 'text-white/75' : 'text-[#0e8a4d]'
            }`}
          >
            Tiết kiệm hơn · Sống khỏe hơn
          </span>
        )}
      </div>
    </Link>
  );
}
