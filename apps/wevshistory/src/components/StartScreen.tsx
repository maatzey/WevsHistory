import showcase from '../data/showcase-tracks.json'

interface StartScreenProps {
  onOpenExample: () => void
  onCopyExample: () => void
  onCreateBlank: () => void
  onImport: () => void
}

export function StartScreen({
  onOpenExample,
  onCopyExample,
  onCreateBlank,
  onImport,
}: StartScreenProps) {
  return (
    <section className="start-screen" aria-labelledby="start-heading">
      <p className="eyebrow">FEATURED REVIEWED COMPARISON</p>
      <h1 id="start-heading">{showcase.topic}</h1>
      <article className="showcase-card">
        <h2>{showcase.project.title}</h2>
        <dl>
          <div><dt>Period</dt><dd>{showcase.period}</dd></div>
          <div><dt>Scope</dt><dd>{showcase.scope}</dd></div>
          <div><dt>Last reviewed</dt><dd>{showcase.reviewDate}</dd></div>
          <div><dt>License</dt><dd>{showcase.license}</dd></div>
        </dl>
        <div className="start-actions">
          <button type="button" onClick={onOpenExample}>Open example read-only copy</button>
          <button type="button" onClick={onCopyExample}>Make a local editable copy</button>
          <button type="button" onClick={onCreateBlank}>Create blank project</button>
          <button type="button" onClick={onImport}>Import a project</button>
        </div>
      </article>
    </section>
  )
}
