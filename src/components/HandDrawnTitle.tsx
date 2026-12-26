interface HandDrawnTitleProps {
  id?: string;
  children: string;
  className?: string;
}

export function HandDrawnTitle({
  id,
  children,
  className = "",
}: HandDrawnTitleProps) {
  return (
    <h1
      id={id}
      className={`relative inline-block pb-2 font-display leading-tight text-[#23395D] ${className}`}
    >
      <span>{children}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 260 14"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-3 w-full"
      >
        <path
          d="M3 9 C 55 4, 118 11, 175 6 C 210 3, 238 8, 257 6"
          fill="none"
          stroke="#23395D"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
    </h1>
  );
}
