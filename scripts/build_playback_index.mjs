import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const catalogPath = resolve('public/catalog.json')
const scanPath = resolve('reports/archive-scan/archive-playback-scan.jsonl')
const csvPath = resolve('reports/archive-scan/active-playback.csv')
const outputPath = resolve('public/playback-index.json')
const reviewPath = resolve('reports/archive-scan/catalog-match-review.json')

const duplicatePairs = [
  [
    "26Men-TroubleAtPinnaclePeak",
    "88afb9e28a85a231fcc719e1",
    "02b2dfec68f666cb60989806"
  ],
  [
    "AlfredHitchcockPresentsTheSorcerersApprentice",
    "d85f6248dc8b23156fdbbe8b",
    "f5257c2769f75dbd72bbf7bb"
  ],
  [
    "BadmanOfBriscoe",
    "182743ddc240e250bc71192b",
    "12550000477ceeee4300d992"
  ],
  [
    "Beverly_Hillbillies_Ep07_The_Servants",
    "07186fbd119f54e5fdf25376",
    "c34b36d85db499bdde1a870c"
  ],
  [
    "Bonanza_-_The_Trail_Gang",
    "d351231e7809b2475a2a7089",
    "5a34c56730f64a0b5edfde6c"
  ],
  [
    "BurkesLaw",
    "6e843ea249cd2849c9a21ec1",
    "22f2d3a91d945a896994a9ad"
  ],
  [
    "CheckmateTheHumanTouch1961",
    "65d3518419a18ca3d00b7ca0",
    "317c9a3401014d0c62d3ff65"
  ],
  [
    "DateWithTheAngels-1950sFamilySitcom-ChristmasEpisode",
    "f65a5b47f61d8617c12e3f02",
    "42747cb5cbfe6b01ab68d104"
  ],
  [
    "Dragnet1951",
    "0d7eb5efcf48c06b490bf816",
    "295e994fbf3717c052a11488"
  ],
  [
    "Dusty_5",
    "b763dd7dd3107ef6c3bb037a",
    "5fb36236062e763865534cbf"
  ],
  [
    "Ed_the_Beneficiary",
    "56bdae4d329397e8930c122b",
    "b56062f24ef9d3f856da449c"
  ],
  [
    "GreenAcresCompleteSeries",
    "c03a57e59bd2ba15e270184e",
    "373b1f9c485e27e218ad873a"
  ],
  [
    "Mama1950",
    "5c11ddcfe26067ec72d25026",
    "272039fd3dc543eeee3412a2"
  ],
  [
    "QuatermassAndThePit-EpisodeOne",
    "cf7fd04bbb8b37c4c4389e02",
    "d0ffba7e7f0abf5f1ee30433"
  ],
  [
    "SherlockHolmes-TheCaseofLadyBeryl",
    "e2efbeacb9c1194a4c58648d",
    "1fd17c1e0e1aeac3b16c8c7e"
  ],
  [
    "SherlockHolmes-TheCaseoftheCunninghamHeritage",
    "8c951c4647d1c28ae081dd88",
    "2c6644b6e6abe5e96c4ca20a"
  ],
  [
    "SherlockHolmes-TheCaseoftheShyBallerina",
    "0bc96bb1762941c988c7c40f",
    "f9c0d10b29bebbedb57e9dfd"
  ],
  [
    "SherlockHolmes-TheManWhoDisappearedfailedPilot",
    "71fe59fc0be534fceb652c25",
    "2e5af87174e04e1cc5750793"
  ],
  [
    "SherlockHolmes1954",
    "163788a671495fffeec6a505",
    "a9a2556d070e2d2664365f4e"
  ],
  [
    "TheEdWynnShow1950",
    "6de7a165badbe972c4561f65",
    "218315bef26fe8fd8d58b95d"
  ],
  [
    "TheRoyRogersShow-OutlawsGirl",
    "69f0967706772500dfba5c26",
    "b231fa6b7e2fb6360dcce703"
  ],
  [
    "Topper-HenriettaSellsTheHouse",
    "3b5b554dc761642ae9e9d8e7",
    "d6f38dccb5b757c82a92fd3c"
  ],
  [
    "UpdateTalesOfTomorrow-AllTheTimeInTheWorld1952",
    "1bd0cde4270212fd48ad358a",
    "c1774f725151421cb983a3ad"
  ],
  [
    "george-mildred-1976-79",
    "34ba6ec6fceefde5ce5c64b5",
    "cb3ab58fec4ec35adfe95363"
  ],
  [
    "studio-one-gian-carlo-menotti-the-medium-1948",
    "dbaec48ecc7450dfc8928f88",
    "d546947128a81e535578e696"
  ],
  [
    "tateseason1",
    "91198b45c13dded4b610b341",
    "5086966bb34b5e2c63d9799e"
  ]
]

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' }
    else if (c !== '\r') field += c
  }
  if (field.length || row.length) { row.push(field); rows.push(row) }
  const [headers, ...data] = rows
  if (!headers) throw new Error('CSV sem cabeçalho')
  return data.filter(r => r.length === headers.length)
    .map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])))
}

const catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
const scan = (await readFile(scanPath, 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line))
const csv = parseCsv(await readFile(csvPath, 'utf8'))

const catalogById = new Map(catalog.map(item => [item.catalog_id, item]))
const scanById = new Map()
for (const row of scan) {
  if (!row.catalog_id || scanById.has(row.catalog_id)) throw new Error('catalog_id ausente ou duplicado na varredura: ' + row.catalog_id)
  scanById.set(row.catalog_id, row)
}
const csvById = new Map()
for (const row of csv) {
  if (!row.catalog_id || csvById.has(row.catalog_id)) throw new Error('catalog_id ausente ou duplicado no CSV: ' + row.catalog_id)
  csvById.set(row.catalog_id, row)
}

if (catalogById.size !== catalog.length) throw new Error('catalog_id duplicado no catálogo')
if (scan.length !== scanById.size) throw new Error('A varredura contém catalog_id repetido')
if (csv.length !== csvById.size) throw new Error('O CSV contém catalog_id repetido')

const index = {}
let exactTitleMatches = 0
let activeCount = 0
for (const row of scan) {
  const item = catalogById.get(row.catalog_id)
  if (!item) throw new Error('Registro da varredura ausente no catálogo: ' + row.catalog_id)
  if (item.title !== row.title) throw new Error('Título divergente para ' + row.catalog_id + ': ' + item.title + ' != ' + row.title)
  if (!row.source_item_id) throw new Error('source_item_id ausente na varredura: ' + row.catalog_id)
  exactTitleMatches++

  const activeRow = csvById.get(row.catalog_id)
  if (row.direct_playback_active === true) {
    if (!activeRow) throw new Error('Mídia ativa ausente do CSV: ' + row.catalog_id)
    if (activeRow.title !== row.title) throw new Error('Título do CSV diverge da varredura: ' + row.catalog_id)
    if (activeRow.source_item_id !== row.source_item_id) throw new Error('source_item_id do CSV diverge: ' + row.catalog_id)
    if (!row.direct_playback_url || activeRow.direct_playback_url !== row.direct_playback_url) throw new Error('URL direta diverge para ' + row.catalog_id)
    activeCount++
  } else if (activeRow) {
    throw new Error('CSV marca como ativa uma mídia que a varredura não validou: ' + row.catalog_id)
  }

  index[row.catalog_id] = {
    source_item_id: row.source_item_id,
    record_match_status: 'EXACT_CATALOG_TITLE',
    direct_playback_active: row.direct_playback_active === true,
    direct_playback_url: row.direct_playback_active === true ? row.direct_playback_url : null,
    media_filename: row.media_filename || null,
    media_format: row.media_format || null,
    media_size: Number(row.media_size) || null,
    http_status: Number(row.http_status) || null,
    content_type_http: row.content_type_http || null,
    technical_status: row.direct_playback_active === true ? 'MEDIA_URL_VALIDATED' : (row.reason || 'MEDIA_NOT_VALIDATED')
  }
}

if (activeCount !== csv.length) throw new Error('Quantidade de mídias ativas diverge: scan=' + activeCount + ', CSV=' + csv.length)

const unmatched = catalog.filter(item => !scanById.has(item.catalog_id))
const unmatchedIds = new Set(unmatched.map(item => item.catalog_id))
const reviewedIds = new Set()
const reviewPairs = duplicatePairs.map(([source, first, second]) => {
  const original = scanById.get(first)
  const candidate = catalogById.get(second)
  if (!original || original.source_item_id !== source) throw new Error('Registro de origem não confere no par: ' + source)
  if (!candidate || !unmatchedIds.has(second)) throw new Error('Registro candidato não está entre os não mapeados: ' + second)
  if (reviewedIds.has(second)) throw new Error('catalog_id candidato repetido na revisão: ' + second)
  reviewedIds.add(second)
  index[second] = {
    source_item_id: null,
    record_match_status: 'NEEDS_SOURCE_MATCH_REVIEW',
    direct_playback_active: false,
    direct_playback_url: null,
    technical_status: 'NOT_ASSOCIATED_PENDING_TITLE_REVIEW',
    candidate_source_item_id: source
  }
  return {
    candidate_catalog_id: second,
    candidate_title: candidate.title,
    candidate_source_item_id: source,
    source_catalog_id: first,
    source_title: original.title,
    source_title_matches_catalog: original.title === catalogById.get(first)?.title,
    candidate_title_matches_source: candidate.title === original.title,
    status: 'MANUAL_REVIEW_REQUIRED'
  }
})
if (reviewedIds.size !== unmatchedIds.size) {
  const missing = [...unmatchedIds].filter(id => !reviewedIds.has(id))
  throw new Error('Há catalog_id sem mapeamento e sem par de revisão: ' + missing.join(', '))
}

const review = {
  generated_at_utc: new Date().toISOString(),
  catalog_records: catalog.length,
  source_records_exactly_matched: scan.length,
  exact_title_matches: exactTitleMatches,
  active_media_records: activeCount,
  catalog_records_pending_source_match: unmatched.length,
  rule: 'A mídia não é copiada para um segundo catalog_id quando o título editorial não foi confirmado. Os candidatos permanecem sem source_item_id e sem URL direta até revisão.',
  review_pairs: reviewPairs
}

await mkdir(dirname(outputPath), { recursive: true })
await mkdir(dirname(reviewPath), { recursive: true })
await writeFile(outputPath, JSON.stringify(index) + '\n')
await writeFile(reviewPath, JSON.stringify(review, null, 2) + '\n')
console.log(JSON.stringify({
  catalog_records: catalog.length,
  source_records_exactly_matched: scan.length,
  exact_title_matches: exactTitleMatches,
  active_media_records: activeCount,
  catalog_records_pending_source_match: unmatched.length,
  candidate_pairs_needing_manual_review: reviewPairs.length,
  playback_index_entries: Object.keys(index).length,
  automatic_media_copy_to_candidates: 0,
  output: outputPath,
  review: reviewPath
}, null, 2))
