interface IkonaProps {
  velikost?: number;
}

function IkonaPisalo({ velikost = 18 }: IkonaProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={velikost}
      height={velikost}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" />
    </svg>
  );
}

export default IkonaPisalo;
