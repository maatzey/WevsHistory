const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

const appRoot = path.resolve(__dirname, '..')
const distDirectory = path.join(appRoot, 'dist')
const showcaseFile = path.join(appRoot, 'src', 'data', 'showcases.generated.json')
const shareDirectory = path.join(distDirectory, 'share')
const logoFile = path.join(appRoot, 'public', 'wevshistory-logo.png')

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function escapeXml(value) {
  return escapeHtml(value)
}

function replaceMeta(html, attribute, key, value) {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(<meta\\s[^>]*${attribute}="${escapedKey}"[^>]*content=")[^"]*("[^>]*>)`, 'i')
  if (!regex.test(html)) {
    throw new Error(`Missing meta tag: ${attribute}="${key}"`)
  }
  return html.replace(regex, `$1${escapeHtml(value)}$2`)
}

function replaceLink(html, rel, value) {
  const regex = new RegExp(`(<link\\s[^>]*rel="${rel}"[^>]*href=")[^"]*("[^>]*>)`, 'i')
  if (!regex.test(html)) {
    throw new Error(`Missing link: rel="${rel}"`)
  }
  return html.replace(regex, `$1${escapeHtml(value)}$2`)
}

function wrapTitle(title, maxChars = 30) {
  const words = title.split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (candidate.length > maxChars && line) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

async function createShareCard(title, outputFile) {
  const lines = wrapTitle(title)
  const titleMarkup = lines.map((line, index) =>
    `<text x="70" y="${330 + index * 88}" fill="#17233a" font-family="Arial, sans-serif" font-size="72" font-weight="700">${escapeXml(line)}</text>`
  ).join('')
  const svg = `
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <rect width="1200" height="630" fill="#f5f2eb"/>
      <rect x="70" y="70" width="1060" height="490" rx="28" fill="#fffdf7" stroke="#d7d1c3"/>
      <rect x="70" y="70" width="1060" height="12" rx="6" fill="#d6a94f"/>
      <text x="70" y="145" fill="#d6a94f" font-family="Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="4">WE VS HISTORY</text>
      ${titleMarkup}
      <line x1="70" y1="525" x2="1130" y2="525" stroke="#b8b09f" stroke-width="3"/>
      <circle cx="220" cy="525" r="10" fill="#d6a94f"/>
      <circle cx="520" cy="525" r="10" fill="#17233a"/>
      <circle cx="820" cy="525" r="10" fill="#d6a94f"/>
      <circle cx="1120" cy="525" r="10" fill="#17233a"/>
      <text x="70" y="575" fill="#667085" font-family="Arial, sans-serif" font-size="24">Wiele osi. Wiele perspektyw.</text>
    </svg>
  `
  await sharp(Buffer.from(svg)).png().toFile(outputFile)
}

async function main() {
  fs.mkdirSync(shareDirectory, { recursive: true })
  const showcases = JSON.parse(fs.readFileSync(showcaseFile, 'utf8'))
  const template = fs.readFileSync(path.join(distDirectory, 'index.html'), 'utf8')
  const genericTitle = 'Wiele osi, wiele perspektyw'

  await createShareCard(genericTitle, path.join(shareDirectory, 'wevshistory-share-card.png'))

  for (const showcase of showcases) {
    const project = showcase.project
    const title = project.titlePl || project.title || 'Linia czasu'
    const description = showcase.topicPl
      ? `${showcase.topicPl}${showcase.periodPl ? ` — ${showcase.periodPl}` : ''}. Odkryj tę linię czasu w We vs History.`
      : `${title}. Odkryj tę linię czasu w We vs History.`
    const id = encodeURIComponent(project.id)
    const url = `https://maatzey.github.io/WevsHistory/app/${id}/`
    const image = `https://maatzey.github.io/WevsHistory/share/${id}-share-card.png`
    const imageFile = path.join(shareDirectory, `${id}-share-card.png`)

    await createShareCard(title, imageFile)

    let page = template
    page = page.replace(/<html lang="[^"]*"/, '<html lang="pl"')
    page = page.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)} — We vs History</title>`)
    page = replaceMeta(page, 'name', 'description', description)
    page = replaceMeta(page, 'property', 'og:title', `${title} — We vs History`)
    page = replaceMeta(page, 'property', 'og:description', description)
    page = replaceMeta(page, 'property', 'og:url', url)
    page = replaceMeta(page, 'property', 'og:image', image)
    page = replaceMeta(page, 'property', 'og:image:alt', `${title} — We vs History`)
    page = replaceMeta(page, 'name', 'twitter:title', `${title} — We vs History`)
    page = replaceMeta(page, 'name', 'twitter:description', description)
    page = replaceMeta(page, 'name', 'twitter:image', image)
    page = replaceLink(page, 'canonical', url)
    page = page.replace(
      /\s*<meta property="og:image" content="\/WevsHistory\/wevshistory-favicon\.png" \/>\s*/i,
      '\n',
    )

    const appDirectory = path.join(distDirectory, 'app', project.id)
    fs.mkdirSync(appDirectory, { recursive: true })
    fs.writeFileSync(path.join(appDirectory, 'index.html'), page)
  }

  console.log(`Generated ${showcases.length} social showcase pages and share cards.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
