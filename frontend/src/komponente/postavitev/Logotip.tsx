import "./Logotip.css";

interface LogotipProps {
  dodatenRazred?: string;
  ariaOznaka?: string;
  href?: string;
}

function Logotip({ dodatenRazred, ariaOznaka, href = "#home" }: LogotipProps) {
  const razred = dodatenRazred ? `brand ${dodatenRazred}` : "brand";

  return (
    <a className={razred} href={href} aria-label={ariaOznaka}>
      <span className="brand-symbol">
        <span />
        <span />
        <span />
      </span>
      <span>
        Povezava<span className="brand-dot">.si</span>
      </span>
    </a>
  );
}

export default Logotip;
