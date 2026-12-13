import FilterPlatna from "./FilterPlatna";
import type { FilterPlatna as Filter } from "./filterElementov";

interface VidnostOmrezjaProps {
  jeJavno: boolean;
  priPreklopuJavno: () => void;
  filter: Filter;
  priSpremembiFiltra: (filter: Filter) => void;
}

function VidnostOmrezja({ jeJavno, priPreklopuJavno, filter, priSpremembiFiltra }: VidnostOmrezjaProps) {
  return (
    <div className="omrezje-vidnost">
      <span className={jeJavno ? undefined : "aktivno"}>Zasebno</span>
      <button
        className="omrezje-preklop"
        type="button"
        role="switch"
        aria-checked={jeJavno}
        aria-label="Omrežje je javno"
        onClick={priPreklopuJavno}
      >
        <span />
      </button>
      <span className={jeJavno ? "aktivno" : undefined}>Javno</span>
      <FilterPlatna filter={filter} priSpremembi={priSpremembiFiltra} />
    </div>
  );
}

export default VidnostOmrezja;
