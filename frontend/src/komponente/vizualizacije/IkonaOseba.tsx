interface IkonaProps {
  velikost?: number;
}

function IkonaOseba({ velikost = 20 }: IkonaProps) {
  return (
    <svg viewBox="0 0 512 512" width={velikost} height={velikost} aria-hidden="true">
      <circle cx="256" cy="148" r="107" fill="currentColor" />
      <path
        d="M64 440C64 350 150 277 256 277C362 277 448 350 448 440a28 28 0 0 1-28 28H92a28 28 0 0 1-28-28Z"
        fill="currentColor"
      />
    </svg>
  );
}

export default IkonaOseba;
