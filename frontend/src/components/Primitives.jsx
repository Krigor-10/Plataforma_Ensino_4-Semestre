import { inferirTomStatus } from "../lib/statusVariant.js";

export function InlineMessage({ children, tone }) {
  const isError = tone === "error";

  return (
    <p
      className={`inline-message inline-message--${tone}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      {children}
    </p>
  );
}

export function StatusPill({ children, tone }) {
  const tomResolvido = tone || (typeof children === "string" ? inferirTomStatus(children) : "info");
  return <span className={`status-pill status-pill--${tomResolvido}`}>{children}</span>;
}

export function EmptyState({ icone, message, titulo }) {
  if (!titulo) {
    return <div className="empty-state">{message}</div>;
  }

  return (
    <div className="empty-state empty-state--destaque" role="status">
      {icone ? (
        <span aria-hidden="true" className="empty-state__icone">
          {icone}
        </span>
      ) : null}
      <h4 className="empty-state__titulo">{titulo}</h4>
      {message ? <p className="empty-state__texto">{message}</p> : null}
    </div>
  );
}

export function PanelCard({ children, description, title }) {
  return (
    <section className="panel-card">
      <header className="panel-card__header">
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </header>
      {children ? <div className="panel-card__body">{children}</div> : null}
    </section>
  );
}

export function MiniList({ emptyMessage, items }) {
  if (!items.length) {
    return <EmptyState message={emptyMessage} />;
  }

  return (
    <div className="mini-list">
      {items.map((item) => (
        <article className="mini-list__item" key={item.id}>
          <div>
            <strong>{item.title}</strong>
            <p>{item.meta}</p>
          </div>
          <span className="chip">{item.badge}</span>
        </article>
      ))}
    </div>
  );
}

export function RouteGate({ text, title }) {
  return (
    <div className="route-gate">
      <div className="marketing-backdrop" />
      <section className="route-gate__card">
        <span className="eyebrow">React SPA</span>
        <h1>{title}</h1>
        <p>{text}</p>
      </section>
    </div>
  );
}
