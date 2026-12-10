// The glass switch in the header: the same two states as in the app.
// Without this script the page simply stays in the glass look.
;(function () {
  var toggle = document.getElementById('glass-toggle')
  if (!toggle) return

  var system =
    window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)')
  var chosen = true

  function render() {
    var overridden = !!(system && system.matches)
    var glass = chosen && !overridden
    document.documentElement.dataset.glass = glass ? 'on' : 'off'
    toggle.setAttribute('aria-checked', String(glass))
    toggle.disabled = overridden
    toggle.title = overridden
      ? 'Your system asks for reduced transparency, so the glass look stays off.'
      : ''
  }

  toggle.addEventListener('click', function () {
    chosen = !chosen
    render()
  })
  if (system && system.addEventListener) system.addEventListener('change', render)

  toggle.hidden = false
  render()
})()
