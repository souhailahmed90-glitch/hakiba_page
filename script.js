const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('visible')
  })
}, { threshold: 0.2 })
document.querySelectorAll('.reveal').forEach(el => io.observe(el))
const hero = document.querySelector('.hero-inner')
let lastY = 0
const onScroll = () => {
  const y = window.scrollY
  const delta = Math.min(1, Math.max(0, 1 - y / 600))
  hero.style.transform = `translateY(${y * 0.05}px) scale(${1 + (1 - delta) * 0.02})`
  const header = document.querySelector('.main-header')
  header && header.classList.toggle('scrolled', y > 10)
}
document.addEventListener('scroll', onScroll, { passive: true })
function bindCarousel(root) {
  const track = root.querySelector('.carousel-track')
  const prev = root.querySelector('.prev')
  const next = root.querySelector('.next')
  const scrollBy = () => {
    const item = track.querySelector(':scope > *')
    const w = item ? item.getBoundingClientRect().width : 300
    return w + 16
  }
  prev?.addEventListener('click', () => track.scrollBy({ left: -scrollBy(), behavior: 'smooth' }))
  next?.addEventListener('click', () => track.scrollBy({ left: scrollBy(), behavior: 'smooth' }))
  let isDown = false, startX = 0, scrollLeft = 0
  const start = x => { isDown = true; startX = x; scrollLeft = track.scrollLeft }
  const move = x => { if (!isDown) return; const dx = x - startX; track.scrollLeft = scrollLeft - dx }
  const stop = () => { isDown = false }
  track.addEventListener('mousedown', e => start(e.pageX))
  track.addEventListener('mousemove', e => move(e.pageX))
  track.addEventListener('mouseleave', stop)
  window.addEventListener('mouseup', stop)
  track.addEventListener('touchstart', e => start(e.touches[0].pageX), { passive: true })
  track.addEventListener('touchmove', e => move(e.touches[0].pageX), { passive: true })
  track.addEventListener('touchend', stop)
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') next.click()
    if (e.key === 'ArrowLeft') prev.click()
  })
}
document.querySelectorAll('.carousel').forEach(bindCarousel)
function bindReviewCarousel(root) {
  const track = root.querySelector('#reviews-track')
  const items = Array.from(track.children)
  const prev = root.querySelector('.prev')
  const next = root.querySelector('.next')
  const dotsWrap = root.querySelector('.carousel-dots')
  let index = 0
  let itemW = 0
  let gap = 16
  function measure() {
    const first = items[0]
    if (!first) return
    const rect = first.getBoundingClientRect()
    itemW = rect.width
    const styles = getComputedStyle(track)
    gap = parseFloat(styles.gap) || 16
  }
  function update() {
    track.style.transform = `translateX(${-index * (itemW + gap)}px)`
    dotsWrap.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-selected', String(i === index)))
  }
  function go(to) {
    index = Math.max(0, Math.min(items.length - 1, to))
    update()
  }
  dotsWrap.innerHTML = items.map((_, i) => `<button role="tab" aria-selected="${i===0}"></button>`).join('')
  dotsWrap.addEventListener('click', e => {
    if (e.target.tagName === 'BUTTON') {
      const i = Array.from(dotsWrap.children).indexOf(e.target)
      go(i)
    }
  })
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') go(index + 1)
    if (e.key === 'ArrowLeft') go(index - 1)
  })
  prev.addEventListener('click', () => go(index - 1))
  next.addEventListener('click', () => go(index + 1))
  let startX = 0, startT = 0, dragging = false
  const start = x => { dragging = true; startX = x; startT = -index * (itemW + gap) }
  const move = x => { if (!dragging) return; const dx = x - startX; track.style.transform = `translateX(${startT + dx}px)` }
  const end = x => {
    if (!dragging) return; dragging = false
    const dx = x - startX
    if (Math.abs(dx) > itemW * 0.3) go(index + (dx < 0 ? 1 : -1))
    else update()
  }
  track.addEventListener('touchstart', e => start(e.touches[0].pageX), { passive: true })
  track.addEventListener('touchmove', e => move(e.touches[0].pageX), { passive: true })
  track.addEventListener('touchend', e => end(e.changedTouches[0].pageX))
  track.addEventListener('mousedown', e => start(e.pageX))
  window.addEventListener('mousemove', e => move(e.pageX))
  window.addEventListener('mouseup', e => end(e.pageX))
  let timer = null
  function play() { timer = setInterval(() => go(index + 1 >= items.length ? 0 : index + 1), 4000) }
  function pause() { if (timer) { clearInterval(timer); timer = null } }
  root.addEventListener('mouseenter', pause)
  root.addEventListener('mouseleave', play)
  window.addEventListener('resize', () => { measure(); update() })
  measure(); update(); play()
}
const reviewsRoot = document.querySelector('.carousel-container')
let reviewsApi = null
if (reviewsRoot) {
  reviewsApi = initInfiniteReviews(reviewsRoot)
  const isMobile = window.matchMedia('(max-width: 768px)').matches
  if (!isMobile) {
    reviewsApi.play()
  }
}
function initInfiniteReviews(root) {
  const track = root.querySelector('.carousel-track')
  const prev = root.querySelector('.carousel-prev')
  const next = root.querySelector('.carousel-next')
  let slides = Array.from(track.children)
  const baseSlides = slides.map(s => s.cloneNode(true))
  baseSlides.forEach(s => track.appendChild(s))
  slides = Array.from(track.children)
  let position = 0
  let speed = 0.5
  let playing = false
  function raf() {
    if (!playing) return
    position -= speed
    const half = track.scrollWidth / 2
    if (Math.abs(position) >= half) position = 0
    track.style.transform = `translateX(${position}px)`
    requestAnimationFrame(raf)
  }
  function play() { if (playing) return; playing = true; requestAnimationFrame(raf) }
  function pause() { playing = false }
  root.addEventListener('mouseenter', pause)
  root.addEventListener('mouseleave', play)
  slides.forEach(s => s.addEventListener('mouseenter', pause))
  slides.forEach(s => s.addEventListener('mouseleave', play))
  prev?.addEventListener('click', () => { position += 380 + 30 })
  next?.addEventListener('click', () => { position -= 380 + 30 })
  return { play, pause }
}
function bindForm(form) {
  const status = form.querySelector('.form-status')
  form.addEventListener('submit', e => {
    e.preventDefault()
    const valid = Array.from(form.elements).every(el => !el.required || !!el.value)
    status.textContent = valid ? 'Thank you. We will be in touch soon.' : 'Please complete all fields.'
  })
}
document.querySelectorAll('form').forEach(bindForm)

const header = document.querySelector('.main-header')
const navLinks = Array.from(document.querySelectorAll('.main-header .nav-link'))
navLinks.forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault()
    const target = document.querySelector(link.getAttribute('href'))
    target && target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
})
function setActive(id) {
  navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id))
}
const targets = navLinks.map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean)
const navIo = new IntersectionObserver(entries => {
  const v = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
  if (v) setActive('#' + v.target.id)
}, { threshold: 0.6, rootMargin: '0px 0px -20% 0px' })
targets.forEach(s => navIo.observe(s))
