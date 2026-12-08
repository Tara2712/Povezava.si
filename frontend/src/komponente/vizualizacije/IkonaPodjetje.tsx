interface IkonaProps {
  velikost?: number;
}

function IkonaPodjetje({ velikost = 20 }: IkonaProps) {
  return (
    <svg viewBox="0 0 24 24" width={velikost} height={velikost} aria-hidden="true">
      <path d="M3 21V9.5L12 3l9 6.5V21h-6v-6H9v6H3Z" fill="currentColor" />
    </svg>
  );
}

export default IkonaPodjetje;
