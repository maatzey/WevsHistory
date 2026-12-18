import inventions from '../data/showcase-tracks.json'
import musicArt from '../data/showcase-music-art.json'
import buildings from '../data/showcase-buildings.json'
import worldWars from '../data/showcase-world-wars.json'
import type { ComparisonProject } from '../types/project'

const showcases = [inventions, musicArt, buildings, worldWars]

interface StartScreenProps {
  onOpenExample: (showcaseId?: string) => void
  onCopyExample: (showcaseId?: string) => void
  onCreateBlank: () => void
  onImport: () => void
  savedProjects?: ComparisonProject[]
  onOpenProject?: (project: ComparisonProject) => void
}

export function StartScreen({
  onOpenExample,
  onCopyExample,
  onCreateBlank,
  onImport,
  savedProjects = [],
  onOpenProject,
}: StartScreenProps) {
  return (
    <section className="start-screen" aria-labelledby="start-heading">
      <div className="start-heading">
        <p className="eyebrow">READY-TO-COMPARE HISTORIES</p>
        <h1 id="start-heading">Compare histories on one shared time scale.</h1>
        <p className="start-description">
          Open a reviewed collection or build a comparison of places, people, organizations, or ideas.
        </p>
      </div>
      <div className="start-actions start-actions--project">
        <button type="button" className="primary-action" onClick={onCreateBlank}>
          Create blank project
        </button>
        <button type="button" className="secondary-action" onClick={onImport}>
          Import a project
        </button>
      </div>
      {savedProjects.length > 0 && (
        <section className="saved-projects" aria-labelledby="saved-projects-heading">
          <div className="saved-projects-heading">
            <p className="eyebrow">LOCAL PROJECTS</p>
            <h2 id="saved-projects-heading">Continue a comparison</h2>
          </div>
          <div className="saved-project-list">
            {savedProjects.slice(0, 3).map((project) => (
              <button
                type="button"
                className="saved-project-card"
                key={project.id}
                onClick={() => onOpenProject?.(project)}
              >
                <span>
                  <strong>{project.title}</strong>
                  <small>{project.tracks.length} tracks · {project.tracks.reduce((total, track) => total + track.events.length, 0)} events</small>
                </span>
                <span aria-hidden="true">Open</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="showcase-section-label">Reviewed comparisons</p>
      <div className="showcase-grid">
        {showcases.map((showcase, index) => (
          <article
            className={`showcase-card${index === 0 ? ' showcase-card--featured' : ''}`}
            key={showcase.project.id}
          >
            <div>
              <p className="showcase-index">
                {index === 0 ? 'FEATURED · ' : ''}{String(index + 1).padStart(2, '0')}
              </p>
              <h2>{showcase.topic}</h2>
              <p className="showcase-scope">{showcase.scope}</p>
            </div>
            {index === 0 && (
              <div className="showcase-preview" aria-label="Preview of parallel invention history tracks">
                <div className="preview-axis" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <i className="preview-dot preview-dot--one" />
                  <i className="preview-dot preview-dot--two" />
                  <i className="preview-dot preview-dot--three" />
                </div>
                <div className="preview-label preview-label--one">Writing</div>
                <div className="preview-label preview-label--two">Industry</div>
                <div className="preview-label preview-label--three">Computing</div>
              </div>
            )}
            <dl>
              <div><dt>Period</dt><dd>{showcase.period}</dd></div>
              <div><dt>Lines</dt><dd>{showcase.project.tracks.length} ready tracks</dd></div>
              <div><dt>Reviewed</dt><dd>{showcase.reviewDate}</dd></div>
            </dl>
            <div className="start-actions">
              <button
                type="button"
                className="read-only-action"
                onClick={() => index === 0 ? onOpenExample() : onOpenExample(showcase.project.id)}
              >
                {index === 0 ? 'Open example read-only copy' : 'Open read-only copy'}
              </button>
              <button type="button" className="copy-action" onClick={() => onCopyExample(showcase.project.id)}>
                Make a local editable copy
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
