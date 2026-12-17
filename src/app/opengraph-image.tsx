import { ImageResponse } from "next/og";

export const alt = "SOLVRA — Comércio e Prestação de Serviços, Lda";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PILLARS = ["Inovação", "Proteção", "Finança", "Acessibilidade"];

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #050f26 0%, #0a2249 60%, #10325f 100%)",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 8, marginRight: 22 }}>
            {["#1e6bff", "#e01b1b", "#ffc107", "#1fa64a"].map((color) => (
              <div
                key={color}
                style={{ width: 16, height: 58, background: color, borderRadius: 8, transform: "skewX(-14deg)" }}
              />
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 52, fontWeight: 700, color: "#ffffff" }}>SOLVRA</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 24, color: "#ffc107", letterSpacing: 6 }}>TECNOLOGIA APLICADA</div>
          <div style={{ display: "flex", fontSize: 62, fontWeight: 700, color: "#ffffff", marginTop: 14 }}>
            Tecnologia de excelência,
          </div>
          <div style={{ display: "flex", fontSize: 62, fontWeight: 700, color: "#ffffff" }}>
            à escala da sua operação
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 24, color: "rgba(255,255,255,0.72)" }}>
          {PILLARS.map((pillar, index) => (
            <div key={pillar} style={{ display: "flex" }}>
              {index > 0 ? <div style={{ display: "flex", margin: "0 16px", color: "rgba(255,255,255,0.32)" }}>·</div> : null}
              <div style={{ display: "flex" }}>{pillar}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
