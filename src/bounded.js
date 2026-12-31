// The same abort signal covers all attempts and reading the final response.
export async function bounded(url, options={}, sleep=ms=>new Promise(r=>setTimeout(r,ms))) {
  const signal=options.signal ?? AbortSignal.timeout(10000)
  const retry=(options.method??'GET')==='GET'
  for(let i=0;;i++) {
    signal.throwIfAborted()
    try {
      const response=await fetch(url,{...options,signal})
      if (!retry || i>=2 || ![502,503,504].includes(response.status) ||
          response.headers.has('retry-after')) return response
      await response.body?.cancel()
    } catch(error) {
      if (!retry || i>=2 || signal.aborted || !(error instanceof TypeError)) throw error
    }
    await sleep(200*2**i+Math.floor(Math.random()*75))
  }
}
