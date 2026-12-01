import { cp, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

execFileSync('node', ['scripts/build_playback_index.mjs'], { stdio: 'inherit' })
execFileSync('vite', ['build'], { stdio: 'inherit' })
await cp('dist/app.html', 'dist/index.html')
await rm('dist/app.html')
