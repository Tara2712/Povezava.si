import { useState } from "react";
import type { User } from "firebase/auth";
import { zacetnice } from "../../storitve/profil";
import "./Avatar.css";

interface AvatarProps {
  uporabnik: User;
  velikost?: number;
}

function Avatar({ uporabnik, velikost = 40 }: AvatarProps) {
  const [napakaSlike, setNapakaSlike] = useState<string | null>(null);
  const slika = uporabnik.photoURL;
  const prikaziSliko = Boolean(slika) && napakaSlike !== slika;

  return (
    <span
      className="avatar"
      style={{ width: velikost, height: velikost, fontSize: velikost * 0.38 }}
      aria-hidden="true"
    >
      {prikaziSliko ? (
        <img
          src={slika!}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setNapakaSlike(slika)}
        />
      ) : (
        zacetnice(uporabnik)
      )}
    </span>
  );
}

export default Avatar;
