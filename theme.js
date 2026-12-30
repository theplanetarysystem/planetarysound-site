// Apply the palette before the stylesheet loads, including on the confirmation page.
;(() => {
  const root = document.documentElement
  const key = 'planetary-theme'
  const url = new URL(location.href)
  const known = value => value === 'dark' || value === 'light'
  let choice = url.searchParams.get('theme')
  if (!known(choice)) {
    try { choice = localStorage.getItem(key) } catch {}
  }

  function apply() {
    const dark = choice !== 'light'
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
  window.addEventListener('storage',event => {
    if (event.key === key || event.key === null) {
      choice = event.newValue
      apply()
    }
  })
})()
