import SubmitButton from "@/components/admin/SubmitButton";
import { readDb } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { deleteMessage, markMessageRead } from "../actions";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const messages = (await readDb()).messages;

  return (
    <div>
      <div className="admin-top">
        <div>
          <h1>Mensagens</h1>
          <p>Pedidos recebidos pelo formulário de contacto e pelo programa de parcerias.</p>
        </div>
      </div>

      {messages.length ? (
        <div style={{ display: "grid", gap: 14 }}>
          {messages.map((message) => (
            <div className="admin-card" key={message.id} style={{ borderLeft: message.read ? "3px solid #e1e6ef" : "3px solid #0c57b8" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                <div>
                  <h2 style={{ fontSize: 16 }}>
                    {message.subject}
                    {message.subject.startsWith("Parceria") && (
                      <span className="status-pill" style={{ marginLeft: 10, background: "#e8f7ee", color: "#0a7a41" }}>parceria</span>
                    )}
                    {!message.read && <span className="status-pill" style={{ marginLeft: 10, background: "#e8f0fb", color: "#0c57b8" }}>nova</span>}
                  </h2>
                  <p className="hint" style={{ marginBottom: 0 }}>
                    {message.name} · {message.email}
                    {message.company ? ` · ${message.company}` : ""} · {formatDate(message.createdAt)}
                  </p>
                </div>
                <div className="admin-actions">
                  <form action={markMessageRead}>
                    <input type="hidden" name="id" value={message.id} />
                    <SubmitButton className="btn btn-ghost btn-sm">{message.read ? "Marcar como nova" : "Marcar como lida"}</SubmitButton>
                  </form>
                  <form action={deleteMessage}>
                    <input type="hidden" name="id" value={message.id} />
                    <SubmitButton className="btn btn-danger btn-sm" confirmMessage="Eliminar esta mensagem?">
                      Eliminar
                    </SubmitButton>
                  </form>
                </div>
              </div>
              <p style={{ marginTop: 14, whiteSpace: "pre-wrap", color: "#33404f" }}>{message.body}</p>
              <p style={{ marginTop: 12 }}>
                <a href={`mailto:${message.email}?subject=Re: ${encodeURIComponent(message.subject)}`} className="link-arrow">
                  Responder por email
                </a>
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-card">
          <p className="hint" style={{ marginBottom: 0 }}>
            Ainda não existem mensagens. Os pedidos enviados em /contactos aparecem aqui.
          </p>
        </div>
      )}
    </div>
  );
}
