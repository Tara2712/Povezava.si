import { useEffect } from "react";

export function usePojavljanje() {
  useEffect(() => {
    const elementi = document.querySelectorAll<HTMLElement>(".pojavi");

    if (!("IntersectionObserver" in window)) {
      elementi.forEach((el) => el.classList.add("vidno"));
      return;
    }

    const opazovalec = new IntersectionObserver(
      (vnosi) => {
        vnosi.forEach((vnos) => {
          if (vnos.isIntersecting) {
            vnos.target.classList.add("vidno");
            opazovalec.unobserve(vnos.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );

    elementi.forEach((el) => opazovalec.observe(el));
    return () => opazovalec.disconnect();
  }, []);
}
