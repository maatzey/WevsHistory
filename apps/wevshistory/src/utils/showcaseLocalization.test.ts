import { describe, expect, it } from 'vitest'
import type { ComparisonProject } from '../types/project'
import { localizeProject, localizeTrack } from './showcaseLocalization'

describe('showcase localization', () => {
  it('uses Polish and English track and project names', () => {
    const project: ComparisonProject = {
      id: 'showcase',
      title: 'World War II',
      titlePl: 'II wojna światowa',
      titleEn: 'World War II',
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
      tracks: [{
        id: 'track',
        title: 'Western Front',
        titlePl: 'Front zachodni',
        titleEn: 'Western Front',
        sortOrder: 0,
        events: [],
      }],
    }

    expect(localizeProject(project, 'pl').title).toBe('II wojna światowa')
    expect(localizeProject(project, 'en').title).toBe('World War II')
    expect(localizeTrack(project.tracks[0], 'pl').title).toBe('Front zachodni')
  })
})
