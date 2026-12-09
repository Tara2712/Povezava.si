interface IkonaProps {
  velikost?: number;
}

function IkonaIskanje({ velikost = 16 }: IkonaProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={velikost}
      height={velikost}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5L21 21" />
    </svg>
  );
}

export default IkonaIskanje;
