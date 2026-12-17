import fs from "node:fs";
import path from "node:path";

let loaded = false;

/**
 * Permite publicar o site com as credenciais num ficheiro (data/config.json) quando o ambiente
 * não tem variáveis definidas — útil em alojamentos onde não se quer configurar nada à mão.
 * Variáveis de ambiente reais têm sempre prioridade.
 */
export function loadDeployConfig() {
  if (loaded) return;
  loaded = true;

  try {
    const file = path.join(process.cwd(), "data", "config.json");
    const data = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    for (const [key, value] of Object.entries(data)) {
      if (typeof value === "string" && value.trim() && !process.env[key]?.trim()) {
        process.env[key] = value.trim();
      }
    }
  } catch {
    // Sem ficheiro: fica apenas com as variáveis de ambiente.
  }
}

loadDeployConfig();
