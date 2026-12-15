export function BrandMark({ size = 32, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#1D4ED8" />
      <path
        d="M8.5 8.5H23.5V12L13.75 20H23.5V23.5H8.5V20L18.25 12H8.5V8.5Z"
        fill="#FFFFFF"
      />
      <rect x="20" y="20" width="3.5" height="3.5" rx="0.75" fill="#047857" />
    </svg>
  );
}

export default BrandMark;
