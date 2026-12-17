"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Payload = { type: string; path?: string; label?: string; target?: string; referrer?: string };

function send(payload: Payload) {
  if (typeof navigator === "undefined" || navigator.doNotTrack === "1") return;
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {
    // segue para fetch
  }
  void fetch("/api/track", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json" },
    keepalive: true,
  }).catch(() => {});
}

const FILE = /\.(pdf|zip|rar|7z|dmg|pkg|exe|msi|apk|docx?|xlsx?|pptx?|csv|txt|mp4|mp3)(\?|#|$)/i;

export default function Tracker() {
  const pathname = usePathname();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname;
    const externalReferrer =
      document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
    send({ type: "view", path, referrer: externalReferrer });

    const term = params.get("q");
    if (window.location.pathname === "/pesquisa" && term) {
      send({ type: "search", path: "/pesquisa", label: term.slice(0, 120) });
    }
  }, [pathname]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      const node = event.target as HTMLElement | null;
      if (!node) return;

      const anchor = node.closest("a");
      if (anchor) {
        const href = anchor.getAttribute("href") ?? "";
        if (!href || href.startsWith("#")) return;
        const label = (anchor.dataset.track || anchor.getAttribute("aria-label") || anchor.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 90);

        if (anchor.hasAttribute("download") || href.startsWith("/media/") || FILE.test(href)) {
          send({ type: "download", path: window.location.pathname, label, target: href.slice(0, 300) });
          return;
        }
        if (/^https?:\/\//i.test(href)) {
          try {
            if (new URL(href).host !== window.location.host) {
              send({ type: "outbound", path: window.location.pathname, label, target: href.slice(0, 300) });
            }
          } catch {
            // href inválido
          }
          return;
        }
        if (anchor.dataset.track || anchor.classList.contains("btn")) {
          send({ type: "click", path: window.location.pathname, label, target: href.slice(0, 300) });
        }
        return;
      }

      const button = node.closest("button, [data-track]") as HTMLElement | null;
      if (!button) return;
      if (!button.dataset.track && !button.classList.contains("btn")) return;
      const label = (button.dataset.track || button.textContent || "").trim().replace(/\s+/g, " ").slice(0, 90);
      if (label) send({ type: "click", path: window.location.pathname, label });
    };

    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, []);

  return null;
}
