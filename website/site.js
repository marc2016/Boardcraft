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
