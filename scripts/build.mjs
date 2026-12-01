import { cp, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'

execFileSync('vite', ['build'], { stdio: 'inherit' })
await cp('dist/app.html', 'dist/index.html')
await rm('dist/app.html')
