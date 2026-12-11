import { useLocation } from "react-router-dom";

export interface StanjePrijave {
  od?: string;
}

export function usePovratnaPot(privzeta = "/"): string {
  const od = (useLocation().state as StanjePrijave | null)?.od;
  return od?.startsWith("/") && !od.startsWith("//") ? od : privzeta;
}
