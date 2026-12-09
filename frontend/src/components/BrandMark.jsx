export default function BrandMark({ size = 32, className = "" }) {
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
      <rect width="32" height="32" rx="7" fill="#0F4C45" />
      <path
        d="M8.5 9.5H23.5L11.5 22.5H23.5"
        stroke="#F7F7F5"
        strokeWidth="3.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <rect x="20.5" y="7.5" width="3" height="3" fill="#6EE7B7" />
    </svg>
  );
}
