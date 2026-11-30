export function TitleEmblem() {
  return (
    <div className="flex flex-col items-center select-none">
      <svg
        viewBox="0 0 360 112"
        className="w-full max-w-[320px] sm:max-w-[350px] h-auto drop-shadow-sm"
        role="img"
        aria-label="ブサイク・スワイプ"
      >
        {/* Crisp layered card-stack emblem behind title */}
        <rect
          x="18"
          y="16"
          width="324"
          height="78"
          rx="18"
          fill="#FFE4E6"
          transform="rotate(-2 180 55)"
        />
        <rect
          x="18"
          y="16"
          width="324"
          height="78"
          rx="18"
          fill="#FFFFFF"
          stroke="#1C1917"
          strokeWidth="3.5"
        />
        {/* Left pixel-style X badge accent */}
        <g transform="translate(32, 34)">
          <rect x="0" y="0" width="38" height="38" rx="10" fill="#334155" />
          <path
            d="M12 12 L26 26 M26 12 L12 26"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="square"
          />
        </g>
        {/* Right pixel-style Heart badge accent */}
        <g transform="translate(290, 34)">
          <rect x="0" y="0" width="38" height="38" rx="10" fill="#F43F5E" />
          <path
            d="M19 28 L10 19.5 C8 17.5 8 13.5 10.5 11.5 C12.8 9.7 16.2 10.3 19 13.5 C21.8 10.3 25.2 9.7 27.5 11.5 C30 13.5 30 17.5 28 19.5 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Main pixel-arcade title lettering */}
        <text
          x="180"
          y="50"
          textAnchor="middle"
          fill="#1C1917"
          fontSize="27"
          fontWeight="800"
          className="font-pixel"
          letterSpacing="1.5"
        >
          ブサイク・スワイプ
        </text>
        {/* Subtitle stamp */}
        <text
          x="180"
          y="78"
          textAnchor="middle"
          fill="#E11D48"
          fontSize="12"
          fontWeight="700"
          letterSpacing="2"
        >
          60秒マッチング仕分けアタック
        </text>
      </svg>
    </div>
  );
}
