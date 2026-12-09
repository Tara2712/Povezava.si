interface ZapiskiOmrezjaProps {
  vrednost: string;
  priSpremembi: (besedilo: string) => void;
}

function ZapiskiOmrezja({ vrednost, priSpremembi }: ZapiskiOmrezjaProps) {
  return (
    <label className="omrezje-zapiski">
      <strong>Zapiski / opombe:</strong>
      <textarea
        rows={4}
        maxLength={20000}
        placeholder="Dodajte zapiske o omrežju ..."
        value={vrednost}
        onChange={(e) => priSpremembi(e.target.value)}
      />
    </label>
  );
}

export default ZapiskiOmrezja;
