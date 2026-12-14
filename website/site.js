// The language of the page. The English page at the root sends a first-time
// visitor on to their browser's language; a language picked from the menu is
// remembered and wins from then on. Without this script every page simply
// stays in its own language.
;(function () {
  var KEY = 'boardcraft.site.language'
  var links = document.querySelectorAll('.languages a[hreflang]')
  var codes = Array.prototype.map.call(links, function (link) {
    return link.getAttribute('hreflang')
  })

  function read() {
    try {
      return localStorage.getItem(KEY)
    } catch (e) {
      return null
    }
  }

  Array.prototype.forEach.call(links, function (link) {
    link.addEventListener('click', function () {
      try {
        localStorage.setItem(KEY, link.getAttribute('hreflang'))
      } catch (e) {
        // Without storage the browser's language decides again next time.
      }
    })
  })

  if (document.documentElement.getAttribute('data-root') !== 'true') return
  var chosen = read()
  var preferred = chosen ? [chosen] : navigator.languages || [navigator.language]
  for (var i = 0; i < preferred.length; i++) {
    var code = String(preferred[i] || '').toLowerCase().split('-')[0]
    if (codes.indexOf(code) === -1) continue
    if (code !== document.documentElement.lang) {
      location.replace(code + '/' + location.hash)
    }
    return
  }
})()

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
    toggle.title = overridden ? toggle.getAttribute('data-reduced') || '' : ''
  }

  toggle.addEventListener('click', function () {
    chosen = !chosen
    render()
  })
  if (system && system.addEventListener) system.addEventListener('change', render)

  toggle.hidden = false
  render()
})()

// The recordings play on their own while they are in view, without controls.
// Without this script, or when the system asks for reduced motion, they keep
// their controls and wait to be started.
;(function () {
  var videos = document.querySelectorAll('.clip video')
  var still =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still || !('IntersectionObserver' in window)) return

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target
        if (entry.isIntersecting) {
          var playing = video.play()
          if (playing && playing.catch) playing.catch(function () {})
        } else {
          video.pause()
        }
      })
    },
    { threshold: 0.4 },
  )
  Array.prototype.forEach.call(videos, function (video) {
    video.controls = false
    observer.observe(video)
  })
})()
