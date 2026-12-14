export const people = [
  { name: 'Client', skills: '' },
  { name: 'Mira', skills: 'image annotation label images bounding boxes vision' },
  { name: 'Dev', skills: 'python clean data sql csv duplicates analysis' },
  { name: 'Noor', skills: 'text sentiment reviews translation language classify' }
]

export function split(brief) {
  const rows = brief.split(/[;\n]+/).map(s => s.trim()).filter(Boolean)
  if (!rows.length || rows.length > 12 || rows.some(s => s.length > 160))
    throw Error('Enter 1–12 tasks of up to 160 characters each.')
  return rows
}

// Raw term frequency with smoothed inverse document frequency.
export function rank(task) {
  const docs = [task, ...people.slice(1).map(p => p.skills)]
    .map(s => s.toLowerCase().match(/[a-z0-9]+/g) || [])
  const terms = [...new Set(docs.flat())]
  const vectors = docs.map(words => terms.map(t => {
    const df = docs.filter(d => d.includes(t)).length
    return words.filter(w => w === t).length * (1 + Math.log((docs.length+1)/(df+1)))
  }))
  const dot = (a,b) => a.reduce((s,x,i) => s + x*b[i], 0)
  const [q,...workers] = vectors
  return workers.map((v,i) => ({
    name: people[i+1].name,
    score: dot(q,v) / (Math.sqrt(dot(q,q)*dot(v,v)) || 1)
  })).sort((a,b) => b.score-a.score)
}
