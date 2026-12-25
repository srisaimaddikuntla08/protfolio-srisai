import type { Project } from '@/lib/content/schema';
import { CoverMedia } from './CoverMedia';

export function ProjectPanel({ project }: { project: Project }) {
  return (
    <article className="panel" data-tone={project.tone} data-project-id={project.slug}>
      <div className="panel-head">
        <span className="panel-no">{project.index}</span>
        <span className="panel-tagline">{project.meta}</span>
      </div>
      <div className="panel-body">
        <h3>
          {project.name}
          {project.tag ? <span className="panel-flag">{project.tag}</span> : null}
        </h3>
        {project.metric ? (
          <p className="panel-metric">
            <span className="panel-metric-value">{project.metric.value}</span>
            <span className="panel-metric-label">{project.metric.label}</span>
          </p>
        ) : null}
        <p className="panel-desc">{project.blurb}</p>
        <ul className="tag-list" aria-label={`${project.name} stack`}>
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
        <div className="panel-links">
          {project.links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
            >
              {link.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
          <button
            className="panel-open"
            type="button"
            data-open-project={project.slug}
            aria-haspopup="dialog"
          >
            Open project <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
      <div className="panel-art" aria-hidden="true">
        <CoverMedia
          cover={project.cover}
          pattern={project.pattern}
          tone={project.tone}
          slug={project.slug}
          name={project.name}
          sizes="(min-width: 1180px) 300px, (min-width: 760px) 38vw, 70vw"
          decorative
        />
      </div>
    </article>
  );
}
