(async()=>{
  const programs = ["family.data", "engine.data", "language.data", "vehicle.data", "controls.data"].map(async name => (await fetch(name)).text())
  for (const [i, pending] of programs.entries()) {
    const code = await pending
    ;(0,eval)(i ? family.patch(code) : code)
  }
})().catch(error=>{
  document.getElementById('loading').textContent='無法載入 / Unable to load '+error.message
  console.error(error)
})
