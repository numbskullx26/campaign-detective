import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function RouteFocus() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.getElementById("main")?.focus({ preventScroll: true });
    document.title = `${pathname === "/compare" ? "Compare" : pathname === "/investigate" ? "Investigate" : "Home"} · Campaign Detective`;
  }, [pathname]);
  return null;
}
