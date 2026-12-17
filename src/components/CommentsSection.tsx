import CommentForm from "@/components/CommentForm";
import { approvedComments } from "@/lib/analytics";
import { formatDate } from "@/lib/format";

export default async function CommentsSection({ path, title }: { path: string; title: string }) {
  const comments = await approvedComments(path);

  return (
    <section className="section section-alt" id="comentarios">
      <div className="container">
        <div className="section-head">
          <div>
            <span className="eyebrow">Comentários</span>
            <h2>O que dizem sobre {title}</h2>
            <p>Deixe a sua opinião. A equipa revê cada comentário antes de o publicar.</p>
          </div>
          <span className="chip">{comments.length} publicado{comments.length === 1 ? "" : "s"}</span>
        </div>

        {comments.length > 0 ? (
          <ul className="comment-list">
            {comments.map((comment) => (
              <li key={comment.id} className="comment-item">
                <div className="comment-head">
                  <strong>{comment.name}</strong>
                  <time dateTime={comment.createdAt}>{formatDate(comment.createdAt)}</time>
                </div>
                <p>{comment.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="comment-empty">Ainda não há comentários publicados nesta página.</p>
        )}

        <div className="comment-form-wrap">
          <h3>Deixar um comentário</h3>
          <CommentForm path={path} pageTitle={title} />
        </div>
      </div>
    </section>
  );
}
