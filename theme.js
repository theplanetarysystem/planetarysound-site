// Apply the palette before the stylesheet loads, including on the confirmation page.
;(() => {
  const root = document.documentElement
  const device = matchMedia('(prefers-color-scheme: dark)')
  const key = 'planetary-theme'
  const url = new URL(location.href)
  const known = value => value === 'dark' || value === 'light'
  let choice = url.searchParams.get('theme')
  if (!known(choice)) {
    try { choice = localStorage.getItem(key) } catch {}
  }

  function apply() {
    const dark = known(choice) ? choice === 'dark' : device.matches
    root.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#080e19' : '#f3f5fa'
    const button = document.querySelector('.theme')
    if (!button) return
    button.hidden = false
    button.title = dark ? 'Switch to light mode' : 'Switch to night mode'
    button.setAttribute('aria-label',button.title)
    window.dispatchEvent(new Event('palettechange'))
  }
  apply()
  document.addEventListener('DOMContentLoaded',() => {
    apply()
    document.querySelector('.theme').addEventListener('click',() => {
      choice = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(key,choice) } catch {}
      apply()
      const current = new URL(location.href)
      if (current.searchParams.has('theme')) {
        current.searchParams.delete('theme')
        history.replaceState(history.state,'',current)
      }
    })
  })
  device.addEventListener('change',() => { if (!known(choice)) apply() })
  window.addEventListener('storage',event => {
    if (event.key === key || event.key === null) {
      choice = event.newValue
      apply()
    }
  })
})()
