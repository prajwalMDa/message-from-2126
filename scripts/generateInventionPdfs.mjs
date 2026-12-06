import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import vm from 'node:vm'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const require = createRequire(import.meta.url)

function loadTsExports(tsFilePath) {
  const src = fs.readFileSync(tsFilePath, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const mod = { exports: {} }
  const fn = vm.runInThisContext(
    `(function(exports, require, module) {\n${outputText}\n})`,
    { filename: tsFilePath },
  )
  fn(
    mod.exports,
    (id) => (id.startsWith('.') ? loadTsExports(path.resolve(path.dirname(tsFilePath), `${id}.ts`)) : require(id)),
    mod,
  )
  return mod.exports
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PUBLIC_DIR = path.join(ROOT, 'public')
const OUT_DIR = path.join(PUBLIC_DIR, 'docs')

const { DISCOVERY_STAGES } = loadTsExports(path.join(ROOT, 'src', 'discoveries', 'discoveryStages.ts'))
const { INVENTION_DOCS_BY_ID } = loadTsExports(path.join(ROOT, 'src', 'discoveries', 'inventionDocs.ts'))

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
]

const browserBin = CHROME_CANDIDATES.find((p) => fs.existsSync(p))
if (!browserBin) {
  throw new Error('Could not find Chrome or Edge executable for headless PDF generation.')
}

fs.mkdirSync(OUT_DIR, { recursive: true })

function toDataUri(relImgPath) {
  const cleanRel = relImgPath.replace(/^\/+/, '')
  const absPath = path.join(PUBLIC_DIR, cleanRel)
  const buf = fs.readFileSync(absPath)
  const ext = path.extname(absPath).toLowerCase() === '.png' ? 'png' : 'jpeg'
  return `data:image/${ext};base64,${buf.toString('base64')}`
}

const KEEP_UPPER = new Set(['ISS', 'AI', 'LED', 'RF', 'UV', 'DC', 'AC', 'MW', 'THZ', 'KPA', 'CO2', 'MRNA', 'ICU', 'DNA', 'GWP'])

function humanizePhrase(str) {
  return String(str ?? '')
    .split(/\s+/)
    .map((word) => {
      const clean = word.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
      if (!word || KEEP_UPPER.has(clean) || /\d/.test(word) || word === 'I') return word
      if (/^[A-Z]+$/.test(clean) && clean.length <= 3) return word
      return word.toLowerCase()
    })
    .join(' ')
}

function lowerFirst(str) {
  if (!str) return ''
  if (/^[A-Z0-9]{2,}/.test(str)) return str
  return str.charAt(0).toLowerCase() + str.slice(1)
}

function ensurePeriod(str) {
  const trimmed = String(str ?? '').trim()
  if (!trimmed) return ''
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
}

function buildDossierHtml(stage, doc, index, totalCount) {
  const imgUri = toDataUri(stage.imageSrc)
  const ordinals = ['First', 'Second', 'Third', 'Fourth']

  const operatingNarrative = doc.operatingSteps
    .map((st, idx) => {
      const lead = ordinals[idx] || `Stage ${idx + 1}`
      return `<p class="body-p"><strong>${lead} — ${st.title} (${st.step}):</strong> ${ensurePeriod(st.detail)}</p>`
    })
    .join('\n')

  const comparisonNarrative = doc.legacyComparison
    .map(
      (row) =>
        `<p class="body-p">With respect to <strong>${humanizePhrase(row.metric)}</strong>, the 2026 baseline recorded ${lowerFirst(row.legacy2026)}, whereas the ${stage.year} deployment achieved ${lowerFirst(row.breakthrough)} — resulting in an observed gain of <strong>${humanizePhrase(row.gain)}</strong>.</p>`,
    )
    .join('\n')

  const technologyNarrative = doc.technologies
    .map(
      (tech, idx) =>
        `<p class="body-p"><strong>Subsystem 0${idx + 1} — ${tech.name} (${tech.metric}):</strong> ${ensurePeriod(tech.mechanism)}</p>`,
    )
    .join('\n')

  const telemetrySentence = doc.specs
    .map((spec) => `${humanizePhrase(spec.label)} was verified at ${spec.value}`)
    .join('; ')

  const evidencePlates = doc.angles
    .map((clip, idx) => {
      const clipUri = clip.imageSrc ? toDataUri(clip.imageSrc) : imgUri
      const imgStyle = clip.imageSrc
        ? 'object-position: center; transform: none;'
        : `object-position: ${clip.focusX}% ${clip.focusY}%; transform: scale(${clip.zoom}); transform-origin: ${clip.focusX}% ${clip.focusY}%;`
      return `
      <figure class="exhibit-plate">
        <div class="exhibit-plate__bar">
          <span>EXHIBIT B-${idx + 1} // ${clip.viewLabel}</span>
          <span>SCALE REF: ${clip.dimensions}</span>
        </div>
        <div class="exhibit-plate__imgwrap">
          <img src="${clipUri}" alt="${clip.viewLabel}" style="${imgStyle}" />
        </div>
        <figcaption class="exhibit-plate__cap">
          <strong>Inspection Finding:</strong> ${ensurePeriod(clip.callout)}
        </figcaption>
      </figure>
    `
    })
    .join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${doc.docCode} — ${stage.title}</title>
<style>
  @page {
    size: A4;
    margin: 15mm 18mm 16mm;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    background: #ffffff;
    color: #111111;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 10.5pt;
    line-height: 1.56;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .sheet {
    max-width: 174mm;
    margin: 0 auto;
    background: #ffffff;
    color: #111111;
  }

  .stamp-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    font-family: "Courier New", Consolas, monospace;
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #111111;
    padding-bottom: 5px;
    border-bottom: 2px solid #000000;
  }

  .stamp-banner span:last-child {
    white-space: nowrap;
    flex-shrink: 0;
  }

  .sub-rule {
    border-bottom: 1px solid #111111;
    margin-top: 2px;
    margin-bottom: 12px;
  }

  .case-block {
    border: 1px solid #111111;
    padding: 10px 13px;
    margin-bottom: 13px;
    background: #ffffff;
  }

  .case-kicker {
    font-family: "Courier New", Consolas, monospace;
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #111111;
    margin-bottom: 4px;
  }

  h1.case-title {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 21pt;
    font-weight: 700;
    line-height: 1.15;
    color: #000000;
    margin-bottom: 5px;
  }

  .case-subtitle {
    font-size: 10.2pt;
    font-style: italic;
    color: #222222;
    margin-bottom: 8px;
  }

  .case-meta-line {
    font-family: "Courier New", Consolas, monospace;
    font-size: 8pt;
    line-height: 1.5;
    color: #111111;
    border-top: 1px solid #cccccc;
    padding-top: 6px;
  }

  .exhibit-plate {
    border: 1px solid #111111;
    background: #ffffff;
    margin-bottom: 13px;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .exhibit-plate__bar {
    display: flex;
    justify-content: space-between;
    padding: 5px 10px;
    border-bottom: 1px solid #111111;
    font-family: "Courier New", Consolas, monospace;
    font-size: 7.8pt;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #000000;
    background: #ffffff;
  }

  .exhibit-plate__imgwrap {
    width: 100%;
    height: 70mm;
    overflow: hidden;
    background: #0a0a0a;
  }

  .exhibit-plate__imgwrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .exhibit-plate__cap {
    padding: 7px 10px;
    border-top: 1px solid #111111;
    font-size: 9.4pt;
    line-height: 1.44;
    color: #111111;
    background: #ffffff;
  }

  .section {
    margin-bottom: 12px;
  }

  .section-head {
    font-family: "Courier New", Consolas, monospace;
    font-size: 9.2pt;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #000000;
    padding-bottom: 3px;
    border-bottom: 1px solid #111111;
    margin-bottom: 7px;
    break-after: avoid;
    page-break-after: avoid;
  }

  .body-p {
    font-size: 10.2pt;
    line-height: 1.56;
    color: #111111;
    margin-bottom: 7px;
    text-align: left;
  }

  .body-p:last-child {
    margin-bottom: 0;
  }

  .endorsement {
    margin-top: 10px;
    padding: 9px 12px;
    border: 1px solid #111111;
    font-size: 9.6pt;
    line-height: 1.5;
    color: #111111;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .doc-signoff {
    margin-top: 14px;
    padding-top: 7px;
    border-top: 1.5px solid #000000;
    display: flex;
    justify-content: space-between;
    font-family: "Courier New", Consolas, monospace;
    font-size: 7.8pt;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: #111111;
    break-inside: avoid;
    page-break-inside: avoid;
  }
</style>
</head>
<body>
  <article class="sheet">
    <header class="stamp-banner">
      <span>INVESTIGATION DOSSIER // ${doc.classification}</span>
      <span>CASE REF: ${doc.docCode}</span>
    </header>
    <div class="sub-rule"></div>

    <div class="case-block">
      <div class="case-kicker">RECORD ${String(index + 1).padStart(2, '0')} OF ${String(totalCount).padStart(2, '0')} &middot; FILED YEAR: ${stage.year} &middot; STATUS: DECLASSIFIED EVIDENCE</div>
      <h1 class="case-title">${stage.title}</h1>
      <p class="case-subtitle">${doc.subtitle}</p>
      <div class="case-meta-line">
        SUBJECT INDICATOR: ${stage.specLabel} RECORDED AT ${stage.specValue}. ARCHIVED BY COALITION OBSERVATORY TECHNICAL REVIEW BOARD.
      </div>
    </div>

    <figure class="exhibit-plate">
      <div class="exhibit-plate__bar">
        <span>EXHIBIT A // PRIMARY SPECIMEN PHOTOGRAPH</span>
        <span>ARCHIVE YEAR: ${stage.year}</span>
      </div>
      <div class="exhibit-plate__imgwrap">
        <img src="${imgUri}" alt="${stage.title}" />
      </div>
      <figcaption class="exhibit-plate__cap">
        <strong>Field Identification:</strong> ${ensurePeriod(stage.description)}
      </figcaption>
    </figure>

    <section class="section">
      <h2 class="section-head">I. Summary of Findings &amp; Historical Necessity</h2>
      <p class="body-p">${ensurePeriod(doc.overview)}</p>
      <p class="body-p">${ensurePeriod(doc.whyRequired)}</p>
    </section>

    <section class="section">
      <h2 class="section-head">II. Reconstructed Operational Sequence</h2>
      <p class="body-p">Investigators verified the operating pipeline of this system across three sequential stages documented during active field deployment.</p>
      ${operatingNarrative}
    </section>

    <section class="section">
      <h2 class="section-head">III. Comparative Analysis Against 2026 Standards</h2>
      <p class="body-p">Direct archival telemetry compares 2026 baseline engineering against verified ${stage.year} operational performance across every primary metric.</p>
      ${comparisonNarrative}
    </section>

    <section class="section">
      <h2 class="section-head">IV. Applied Subsystems, Materials &amp; Safety Architecture</h2>
      ${technologyNarrative}
      <p class="body-p"><strong>Materials &amp; Fail-Safe Design:</strong> ${ensurePeriod(doc.materialsAndSafety)}</p>
      <p class="body-p"><strong>Societal &amp; Global Impact:</strong> ${ensurePeriod(doc.societalImpact)}</p>
    </section>

    <section class="section">
      <h2 class="section-head">V. Verified Field Instrumentation Readouts</h2>
      <p class="body-p">Continuous monitoring across municipal inspection nodes confirmed the following instrument measurements for the ${stage.year} deployment: ${telemetrySentence}.</p>
    </section>

    <section class="section">
      <h2 class="section-head">VI. Macro Photographic Evidence Plates</h2>
      <p class="body-p">The evidence plates below preserve unedited detail crops isolated directly from the recovered specimen scan, documenting surface finishes, structural seams, and active assemblies.</p>
      ${evidencePlates}
    </section>

    <div class="endorsement">
      <strong>ARCHIVAL VERIFICATION STATEMENT:</strong> All descriptive statements and comparative telemetry recorded in dossier ${doc.docCode} originate from preserved Coalition Observatory municipal logs and reflect verified ${stage.year} physical deployments transmitted over the 1.42 THz parity bridge.
    </div>

    <footer class="doc-signoff">
      <span>COALITION OBSERVATORY // PERMANENT ARCHIVE</span>
      <span>END OF FILE: ${doc.docCode}</span>
    </footer>
  </article>
</body>
</html>`
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dossier-2126-'))

try {
  // Regenerate every dossier defined in INVENTION_DOCS_BY_ID (ordered with active DISCOVERY_STAGES first)
  const orderedIds = [
    ...DISCOVERY_STAGES.map((s) => s.id),
    ...Object.keys(INVENTION_DOCS_BY_ID).filter((id) => !DISCOVERY_STAGES.some((s) => s.id === id)),
  ]
  const totalCount = DISCOVERY_STAGES.length

  orderedIds.forEach((id, idx) => {
    const doc = INVENTION_DOCS_BY_ID[id]
    const stage = DISCOVERY_STAGES.find((s) => s.id === id) ?? {
      id,
      year: Number(doc.docCode.match(/\d{4}/)?.[0] ?? 2126),
      title: 'The message gap',
      description: doc.subtitle,
      specLabel: 'SIGNAL LOCK',
      specValue: '1.42 THZ BRIDGE',
      imageSrc: '/images/discoveries/2126-portal.jpg',
    }
    const html = buildDossierHtml(stage, doc, Math.min(idx, totalCount - 1), totalCount)
    const htmlPath = path.join(tmpDir, `${id}.html`)
    const outPdfPath = path.join(OUT_DIR, doc.fileName)
    fs.writeFileSync(htmlPath, html, 'utf8')

    execFileSync(
      browserBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--no-pdf-header-footer',
        `--print-to-pdf=${outPdfPath}`,
        `file:///${htmlPath.replace(/\\/g, '/')}`,
      ],
      { stdio: 'pipe' },
    )
    const sizeKb = Math.round(fs.statSync(outPdfPath).size / 1024)
    console.log(`Generated ${doc.fileName} (${sizeKb} KB)`)
  })
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true })
}
