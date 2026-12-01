import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const csvPath = resolve('reports/archive-scan/active-playback.csv')
const outputPath = resolve('public/playback-index.json')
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
  const rows=[]; let row=[], field='', quoted=false
  for(let i=0;i<text.length;i++) {
    const c=text[i]
    if(quoted) { if(c==='"' && text[i+1]==='"'){field+='"';i++} else if(c==='"') quoted=false; else field+=c }
    else if(c==='"') quoted=true
    else if(c===','){row.push(field);field=''}
    else if(c==='\\n'){row.push(field);rows.push(row);row=[];field=''}
    else if(c!=='\\r') field+=c
  }
  if(field.length || row.length){row.push(field);rows.push(row)}
  const [headers,...data]=rows
  return data.filter(r=>r.length===headers.length).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]])))
}

const csv=parseCsv(await readFile(csvPath,'utf8'))
const bySource=new Map()
for(const row of csv) {
  if(!row.source_item_id || !row.direct_playback_url) continue
  const entry={source_item_id:row.source_item_id,direct_playback_active:true,direct_playback_url:row.direct_playback_url,media_filename:row.media_filename,media_format:row.media_format,media_size:Number(row.media_size)||null,http_status:Number(row.http_status)||null,content_type_http:row.content_type_http}
  if(bySource.has(row.source_item_id)) throw new Error('source_item_id duplicado no CSV: '+row.source_item_id)
  bySource.set(row.source_item_id,entry)
}
const byCatalog=new Map(csv.map(r=>[r.catalog_id,r]))
const index={}
for(const row of csv) index[row.catalog_id]={source_item_id:row.source_item_id,direct_playback_active:true,direct_playback_url:row.direct_playback_url,media_filename:row.media_filename,media_format:row.media_format,media_size:Number(row.media_size)||null,http_status:Number(row.http_status)||null,content_type_http:row.content_type_http}
let expanded=0
for(const [source,first,second] of duplicatePairs) {
  const base=bySource.get(source)
  if(!base) throw new Error('Fonte duplicada sem mídia no CSV: '+source)
  if(!index[first]) throw new Error('Primeiro catalog_id ausente do CSV: '+first)
  if(index[second]) throw new Error('Segundo catalog_id já existe: '+second)
  index[second]={...base}
  expanded++
}
if(Object.keys(index).length!==csv.length+expanded) throw new Error('Contagem inesperada do índice')
await mkdir(dirname(outputPath),{recursive:true})
await writeFile(outputPath,JSON.stringify(index)+'\\n')
console.log(JSON.stringify({csv_rows:csv.length,unique_source_item_ids:bySource.size,duplicate_catalog_rows_expanded:expanded,index_entries:Object.keys(index).length,output:outputPath},null,2))
