import inventions from '../data/showcase-tracks.json'
import musicArt from '../data/showcase-music-art.json'
import buildings from '../data/showcase-buildings.json'
import worldWars from '../data/showcase-world-wars.json'

const showcases = [inventions, musicArt, buildings, worldWars]

interface StartScreenProps {
  onOpenExample: (showcaseId?: string) => void
  onCopyExample: (showcaseId?: string) => void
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
      <div className="start-heading">
        <p className="eyebrow">READY-TO-COMPARE HISTORIES</p>
        <h1 id="start-heading">Choose a history to explore.</h1>
      </div>
      <div className="showcase-grid">
        {showcases.map((showcase, index) => (
          <article className="showcase-card" key={showcase.project.id}>
            <div>
              <p className="showcase-index">{String(index + 1).padStart(2, '0')}</p>
              <h2>{showcase.topic}</h2>
            </div>
            <dl>
              <div><dt>Period</dt><dd>{showcase.period}</dd></div>
              <div><dt>Lines</dt><dd>{showcase.project.tracks.length} ready tracks</dd></div>
              <div><dt>Reviewed</dt><dd>{showcase.reviewDate}</dd></div>
            </dl>
            <div className="start-actions">
              <button
                type="button"
                onClick={() => index === 0 ? onOpenExample() : onOpenExample(showcase.project.id)}
              >
                {index === 0 ? 'Open example read-only copy' : 'Open read-only copy'}
              </button>
              <button type="button" onClick={() => onCopyExample(showcase.project.id)}>
                Make a local editable copy
              </button>
            </div>
          </article>
        ))}
      </div>
      <div className="start-actions start-actions--project">
        <button type="button" onClick={onCreateBlank}>Create blank project</button>
        <button type="button" onClick={onImport}>Import a project</button>
      </div>
    </section>
  )
}
