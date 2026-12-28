import { readFile, readdir } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
const bytes = { js: 0, css: 0 }
let total = 0
for (const file of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const contents = await readFile(file.parentPath + '/' + file.name)
  total += contents.length
  const type = file.name.split('.').pop()
  if (type === 'js' || type === 'css') bytes[type] += gzipSync(contents).length
  if (/Pulse Drive|Echo Scan|audio\/wav|BEGIN PRIVATE KEY/.test(contents.toString()))
    throw Error('Unexpected production content in ' + file.name)
}
console.log('Asset bytes', total, 'Gzipped code bytes', bytes)
if (total > 350 * 1024 || bytes.js > 80 * 1024 || bytes.css > 35 * 1024)
  throw Error('Asset budget exceeded')
