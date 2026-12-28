export async function reviewPages(api,token) {
  const rows=[]
  // Preserve all revision markers for the editor before publishing.
  for (;;) {
    const page=await api('submissions?select=slug,rev&order=submitted.desc,slug.asc&limit=50&offset='+rows.length,token)
    if(page.length && rows.at(-1)?.slug===page.at(-1).slug) throw Error('Refresh queue.')
    rows.push(...page)
    if(page.length<50) return rows
  }
}
