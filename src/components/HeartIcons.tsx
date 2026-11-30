import { MAX_HEARTS } from '../game/rules';

interface HeartIconsProps {
  hearts: number;
  justDamagedIndex: number | null;
}

export function HeartIcons({ hearts, justDamagedIndex }: HeartIconsProps) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`残りハート ${hearts} / ${MAX_HEARTS}`}
      data-testid="hearts-display"
    >
      {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
        const isFull = idx < hearts;
        const isCracking = justDamagedIndex === idx;
        return (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className={`w-6 h-6 transition-transform ${
              isCracking ? 'animate-heart-crack' : ''
            }`}
            aria-hidden="true"
          >
            {/* Outer dark silhouette + fill */}
            <path
              d="M12 20.5 L4.3 13.2 C2.1 11.1 2.1 7.4 4.3 5.3 C6.3 3.4 9.5 3.6 12 6.4 C14.5 3.6 17.7 3.4 19.7 5.3 C21.9 7.4 21.9 11.1 19.7 13.2 Z"
              fill={isFull ? '#F43F5E' : isCracking ? '#FCA5A5' : '#E7E5E4'}
              stroke={isFull ? '#881337' : '#A8A29E'}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Top specular highlight on full heart */}
            {isFull && (
              <path
                d="M6.8 7.5 C7.5 6.6 8.8 6.4 9.6 7"
                stroke="#FFE4E6"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {/* Crack line when damaged */}
            {!isFull && (
              <path
                d="M12.2 6.8 L10.6 10.6 L13.4 13.2 L11.4 17.2"
                stroke={isCracking ? '#BE123C' : '#A8A29E'}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}
          </svg>
        );
      })}
    </div>
  );
}
