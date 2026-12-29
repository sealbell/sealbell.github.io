// Each scene is self-contained so the same function runs on the card, in the
// workbench and in downloaded examples. All positions use an 800 × 400 stage.
function cursors(stage, settings, image) {
  const canvas = document.createElement('canvas')
  const scale = stage.closest('.lab-card') ? 1 : 2
  canvas.width = 800 * scale
  canvas.height = 400 * scale
  canvas.style.cssText = 'width:100%;height:100%;display:block'
  stage.append(canvas)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  const arrow = new Path2D('M0 0 L7 29 L13 18 L25 15 Z')
  const clamp = x => Math.max(0, Math.min(x, 1))
  const ease = x => x * x * (3 - 2 * x)
  const tasks = [
    {name: 'Seal', color: '#52e5fa', x: 58, y: 146, start: 680, end: 1810},
    {name: 'Pixel', color: '#c09cff', x: 450, y: 63, start: 630, end: 2290},
    {name: 'Byte', color: '#ff86b8', x: 58, y: 298, start: 850, end: 2030}
  ]

  function pointer(x, y, name) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fill(arrow)
    ctx.strokeStyle = 'white'
    ctx.lineJoin = 'round'
    ctx.stroke(arrow)
    if (settings.names && name) {
      const dx = Math.min(16, 704 - x)
      ctx.beginPath()
      ctx.roundRect(dx, 24, 82, 34, 6)
      ctx.fill()
      ctx.fillStyle = '#071325'
      ctx.textAlign = 'center'
      ctx.font = 'bold 22px Consolas, system-ui, sans-serif'
      ctx.fillText(name, dx + 41, 48)
    }
    ctx.restore()
  }

  function box(x, y, w, h) {
    ctx.strokeRect(x, y, w, h)
    for (const left of [x, x + w]) {
      for (const top of [y, y + h]) ctx.fillRect(left - 4, top - 4, 8, 8)
    }
  }

  return function draw(ms) {
    ctx.fillStyle = '#0c1b36'
    ctx.fillRect(0, 0, 800, 400)
    ctx.fillStyle = '#34496a'
    for (let i = 10; i < 800; i += 20) {
      for (let j = 10; j < 400; j += 20) ctx.fillRect(i, j, 2, 2)
    }
    ctx.fillStyle = '#52e5fa'
    ctx.font = 'bold 24px Consolas, system-ui, sans-serif'
    ctx.fillText('> Hello, World!', 58, 112)
    for (const [i, task] of tasks.entries()) {
      const {x, y, name, color, start, end} = task
      const t = clamp((ms - start) / (end - start))
      const f = clamp(t / 0.83)
      const amount = ease(f)
      const show = settings.guides && ms >= start && ms < end
      ctx.save()
      ctx.fillStyle = ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      let px = x
      let py = y
      if (name === 'Seal') {
        const text = 'I’m SealBell'
        const typed = text.slice(0, Math.floor(f * text.length))
        ctx.font = 'bold 54px system-ui, sans-serif'
        ctx.fillStyle = '#f4f8ff'
        ctx.fillText(typed, x, y + 53)
        px += ctx.measureText(typed).width + 3
        py += 59
        ctx.fillStyle = color
        if (show) ctx.fillRect(px, y, 3, 65)
      } else if (name === 'Pixel') {
        const w = 296 * amount
        const h = 162 * amount
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, y, w, h)
        ctx.clip()
        ctx.drawImage(image, 0, image.height / 2, image.width, image.height / 2, x, y, 296, 162)
        ctx.restore()
        if (show) {
          ctx.setLineDash([6, 8])
          ctx.strokeStyle = '#b69bff88'
          ctx.strokeRect(x, y, 296, 162)
          ctx.setLineDash([])
          ctx.strokeStyle = color
          box(x, y, w, h)
        }
        px += w
        py += h
      } else {
        const w = 682 * amount
        ctx.fillRect(x, y - 1, w, 3)
        if (show) box(x, y, w, 0)
        px += w
      }
      if (i < settings.count && ms < end) {
        if (ms < start) {
          const p = ease(ms / start)
          px = 24 + (x - 24) * p
          py = 24 + (y - 24) * p - 40 * Math.sin(Math.PI * p)
        }
        ctx.globalAlpha = clamp((1 - t) * 6)
        pointer(px, py, ms >= start ? name : '')
      }
      ctx.restore()
    }
  }
}

function iris(stage, settings, image) {
  const layers = [0, 1].map(() => {
    const layer = document.createElement('div')
    layer.style.cssText = 'position:absolute;inset:0;overflow:hidden'
    const art = image.cloneNode()
    art.style.cssText = 'display:block;width:100%;height:200%;max-height:none'
    layer.append(art)
    stage.append(layer)
    return layer
  })
  return function draw(ms, duration) {
    const t = ms / duration
    const progress = settings.smooth ? t * t * (3 - 2 * t) : t
    const x = settings.origin
    const y = settings.height
    // CSS circle percentages are relative to the normalized diagonal.
    const dx = Math.max(100 - x, x) * 2
    const dy = Math.max(100 - y, y)
    const radius = Math.hypot(dx, dy) * progress / Math.sqrt(2.5)
    layers[0].firstChild.style.transform = settings.reverse ? '' : 'translateY(-50%)'
    layers[1].firstChild.style.transform = settings.reverse ? 'translateY(-50%)' : ''
    layers[1].style.clipPath = t === 1 ? 'none' :
      'circle(' + radius + '% at ' + x + '% ' + y + '%)'
  }
}

function gravity(stage, settings) {
  const canvas = document.createElement('canvas')
  const scale = stage.closest('.lab-card') ? 1 : 2
  canvas.width = 800 * scale
  canvas.height = 400 * scale
  canvas.style.cssText = 'width:100%;height:100%;display:block'
  stage.append(canvas)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  let seed = 73
  function random() {
    seed = seed * 16807 % 2147483647
    return seed / 2147483647
  }
  const stars = Array.from({length: 3600}, (_, i) => ({
    side: i % 2 ? 1 : -1,
    phase: random(),
    speed: random() > 0.6 ? 3 : 2,
    arm: Math.floor(random() * 3),
    noise: (random() + random() + random() - 1.5),
    size: 0.9 + random() ** 3 * 2.6,
    light: 0.25 + random() * 0.75
  }))
  const colors = ['#3efcff', '#5786ff', '#6fcaff', '#af70ff', '#ff99eb', '#7953ff']
  const arrow = new Path2D('M0 0 L10 29 L15 17 L28 15 Z')
  return function draw(ms, duration) {
    const time = ms / duration
    const x = settings.x * 8
    const y = settings.y * 4
    ctx.fillStyle = '#050e24'
    ctx.fillRect(0, 0, 800, 400)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < settings.count; i++) {
      const s = stars[i]
      const r = 1 - (s.phase + time * s.speed) % 1
      const distance = r * (s.side < 0 ? x + 45 : 845 - x)
      const angle = r * 4.9 + s.arm * 1.6 - time * Math.PI * 2
      const spread = (3 + r * 49) * s.noise
      const bend = settings.spin ? Math.sin(angle) * 139 * Math.sin(r * 2.2) : 0
      const px = x + s.side * distance
      const py = y + s.side * (bend + r * (s.arm - 1) * 80) + spread
      const size = s.size
      ctx.fillStyle = colors[s.arm + (s.side > 0 ? 3 : 0)]
      if (settings.glow) {
        ctx.globalAlpha = s.light * 0.085
        ctx.fillRect(px - size * 2, py - size * 1.1, size * 5, size * 3.2)
      }
      ctx.globalAlpha = s.light
      ctx.fillRect(px, py, size, size)
    }
    ctx.restore()
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#f8fbff'
    ctx.fill(arrow)
    ctx.restore()
  }
}

;
// This player is shared by the lab and standalone examples. It has one
// animation clock, even when replay, speed and position change in one frame.
async function createPlayer(stage, scene, settings, duration, art, update = () => {}) {
  const image = new Image()
  if (art) {
    image.src = art
    await image.decode()
  }
  const draw = scene(stage, settings, image)
  let time = 0
  let frame = null
  let last = 0
  function render() {
    draw(time, duration)
    update(time, frame !== null)
  }
  function pause() {
    cancelAnimationFrame(frame)
    frame = null
    render()
  }
  function seek(ms) {
    time = Math.min(duration, Math.max(0, ms))
    pause()
  }
  function tick(now) {
    time += Math.max(0, now - last) * settings.speed
    last = now
    if (time >= duration) return seek(duration)
    frame = requestAnimationFrame(tick)
    render()
  }
  function play(from = time) {
    cancelAnimationFrame(frame)
    time = from >= duration ? 0 : from
    last = performance.now()
    frame = requestAnimationFrame(tick)
    render()
  }
  function toggle() {
    if (frame === null) play()
    else pause()
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  return {play, pause, seek, toggle, render}
}

const demos = {
  cursors: {
    scene: cursors, defaults: {count: 3, names: true, guides: true},
    slider: ['count', 'Cursors', 1, 3, 1],
    switches: {names: 'Names', guides: 'Guides'}
  },
  iris: {
    scene: iris, defaults: {origin: 20, height: 50, reverse: false, smooth: true},
    slider: ['origin', 'Center X', 0, 100, 1, '%'],
    switches: {reverse: 'Day to night', smooth: 'Easing'}
  },
  gravity: {
    scene: gravity, defaults: {count: 2400, spin: true, glow: true, x: 54, y: 52},
    slider: ['count', 'Particles', 200, 3600, 200],
    switches: {spin: 'Spin', glow: 'Glow'}
  }
}

const byId = id => document.getElementById(id)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const digits = ms => (ms / 1000).toFixed(2)
function fill(input) {
  input.style.setProperty('--fill', (input.value - input.min) / (input.max - input.min) * 100 + '%')
}

async function preview(stage, card) {
  const {scene, duration, poster, art} = stage.dataset
  const {defaults, scene: setup} = demos[scene]
  const player = await createPlayer(stage, setup, {speed: 1, ...defaults}, +duration, art)
  const still = () => player.seek(scene === 'cursors' ? 1630 : +poster)
  function start() {
    if (!reduced.matches) player.play(0)
  }
  still()
  if (card.matches(':focus-visible') || (matchMedia('(hover:hover)').matches && card.matches(':hover'))) start()
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') start()
  })
  card.addEventListener('pointerleave', still)
  card.addEventListener('focus', start)
  card.addEventListener('blur', still)
  reduced.addEventListener('change', still)
  return still
}

function bindPointer(stage, scene, settings, player, onChange = () => {}) {
  if (scene === 'cursors') return
  function point(event) {
    const box = stage.getBoundingClientRect()
    const percent = fraction => Math.max(0, Math.min(100, Math.round(fraction * 100)))
    const x = percent((event.clientX - box.left) / box.width)
    const y = percent((event.clientY - box.top) / box.height)
    if (scene === 'iris') {
      settings.origin = x
      settings.height = y
      player.play(0)
    } else {
      settings.x = x
      settings.y = y
      player.render()
    }
    onChange()
  }
  if (scene === 'iris') stage.onclick = point
  else {
    stage.style.touchAction = 'none'
    stage.onpointerdown = point
    stage.onpointermove = point
  }
}

async function mountExample(scene, settings, duration, art) {
  const stage = document.createElement('div')
  stage.style.cssText = 'position:relative;aspect-ratio:2;max-width:1050px;margin:auto;overflow:hidden'
  const play = document.createElement('button')
  play.style.cssText = 'font:inherit;margin:16px;padding:8px 18px;border:0;border-radius:8px;background:#52e5fa;cursor:pointer'
  const seek = document.createElement('input')
  Object.assign(seek, {type: 'range', min: 0, max: duration})
  seek.setAttribute('aria-label', 'Timeline')
  seek.style.cssText = 'width:50%;accent-color:#52e5fa'
  document.body.append(stage, play, seek)
  function update(time, playing) {
    seek.value = time
    play.textContent = playing ? 'Pause' : 'Play'
  }
  const player = await createPlayer(stage, scene, settings, duration, art, update)
  seek.oninput = () => player.seek(+seek.value)
  play.onclick = () => player.toggle()
  bindPointer(stage, scene.name, settings, player)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) player.seek(duration * 0.6)
  else player.play()
}

// The preview, clipboard and export all use the exact functions running above.
function example(setup, settings, duration, art) {
  return [
    'const settings = ' + JSON.stringify(settings, null, 2),
    'const duration = ' + duration,
    '',
    setup.toString(),
    '',
    createPlayer.toString(),
    '',
    bindPointer.toString(),
    '',
    mountExample.toString(),
    '',
    'mountExample(' + setup.name + ', settings, duration, ' + JSON.stringify(art) + ')'
  ].join('\n')
}

function showCode(code) {
  const output = document.querySelector('#source code')
  const tokens = /(\/\/.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:const|let|function|async|await|new|for|of|return|if|else)\b|\b(?:true|false|\d+(?:\.\d+)?)\b)/g
  for (const [index, line] of code.split('\n').entries()) {
    const row = output.children[index] || output.appendChild(document.createElement('span'))
    if (row.textContent === line && row.dataset.line) continue
    row.replaceChildren()
    row.dataset.line = index + 1
    line.split(tokens).forEach((word, i) => {
      if (i % 2 === 0) return row.append(word)
      const token = document.createElement('span')
      token.className = word.startsWith('//') ? 'comment' : /^['"]/.test(word) ? 'string' :
        /^(true|false|\d)/.test(word) ? 'value' : 'keyword'
      token.textContent = word
      row.append(token)
    })
  }
}

async function embedArt(url) {
  if (!url) return ''
  const response = await fetch(url)
  if (!response.ok) throw Error(response.status)
  const blob = await response.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

function downloads(scene, getCode, art) {
  let timer
  function notify(message) {
    clearTimeout(timer)
    byId('lab-status').textContent = message
    timer = setTimeout(() => { byId('lab-status').textContent = '' }, 2300)
  }
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(getCode())
      notify('Example code copied')
    } catch {
      selectView(true)
      const range = new Range()
      range.selectNodeContents(document.querySelector('#source code'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      notify('Code selected. Copy it manually.')
    }
  }
  byId('download').onclick = async () => {
    const title = document.querySelector('h1').textContent
    const js = getCode()
    try {
      const code = art ? js.replace(art, await embedArt(art)) : js
      const html = [
        '<!doctype html><html lang="en-US"><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>' + title + ' · SealBell Lab</title>',
        '<body style="background:#090f1d;color:#d3e8ff;text-align:center;font:16px system-ui">',
        '<h1>' + title + '</h1><p>' + byId('hint').textContent + '</p>',
        '<script>', code, '</script></body></html>'
      ].join('\n')
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([html], {type: 'text/html;charset=utf-8'}))
      link.download = 'sealbell-' + scene + '.html'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      notify('Couldn’t load the assets. Try downloading again.')
    }
  }
}

function selectView(code) {
  byId('show-code').setAttribute('aria-pressed', code)
  byId('show-theory').setAttribute('aria-pressed', !code)
  byId('source').hidden = !code
  byId('theory').hidden = code
  byId('copy').hidden = !code
}

function fullscreen(panel) {
  const button = byId('expand')
  function sync() {
    const expanded = document.fullscreenElement === panel || panel.classList.contains('expanded')
    button.setAttribute('aria-pressed', expanded)
    button.title = expanded ? 'Exit full screen' : 'Full screen'
    button.setAttribute('aria-label', button.title)
  }
  sync()
  document.addEventListener('fullscreenchange', sync)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      panel.classList.remove('expanded')
      sync()
    }
  })
  button.onclick = async () => {
    if (document.fullscreenElement) return document.exitFullscreen()
    if (document.fullscreenEnabled && !panel.classList.contains('expanded')) {
      try { return await panel.requestFullscreen() } catch {}
    }
    panel.classList.toggle('expanded')
    sync()
  }
}

async function workbench(stage) {
  const {scene, art, duration, poster} = stage.dataset
  const {scene: setup, defaults, slider, switches} = demos[scene]
  const settings = {speed: 1, ...defaults}
  const seek = byId('seek')
  const play = byId('play')
  const amount = byId('amount')
  const form = byId('controls')
  const [key, label, min, max, step, unit = ''] = slider
  byId('amount-name').textContent = label
  Object.assign(amount, {name: key, min, max, step, defaultValue: defaults[key]})
  for (const [name, title] of Object.entries(switches)) {
    const row = document.createElement('label')
    const box = document.createElement('input')
    Object.assign(box, {type: 'checkbox', name, defaultChecked: defaults[name]})
    box.setAttribute('role', 'switch')
    row.append(title, box)
    byId('switches').append(row)
  }
  const player = await createPlayer(stage, setup, settings, +duration, art, (time, playing) => {
    seek.value = Math.round(time)
    fill(seek)
    byId('clock').textContent = digits(time) + ' / ' + digits(duration) + ' s'
    seek.setAttribute('aria-valuetext', digits(time) + ' seconds')
    play.setAttribute('aria-pressed', playing)
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    play.title = playing ? 'Pause' : 'Play'
  })
  const url = art ? new URL(art, location.href).href : ''
  const code = () => example(setup, settings, duration, url)
  let pending
  function refresh() {
    form.querySelector('output').textContent = settings[key] + unit
    fill(amount)
    if (!pending) pending = setTimeout(() => {
      showCode(code())
      pending = null
    }, 70)
  }
  form.oninput = event => {
    const field = event.target
    settings[field.name] = field.type === 'checkbox' ? field.checked : +field.value
    if (seek.value === duration && scene !== 'gravity') player.seek(+poster)
    else player.render()
    refresh()
  }
  form.onreset = () => {
    Object.assign(settings, {speed: 1}, defaults)
    player.seek(+poster)
    queueMicrotask(refresh)
  }
  play.onclick = () => player.toggle()
  seek.oninput = () => player.seek(+seek.value)
  byId('rewind').onclick = byId('replay-demo').onclick = () => player.play(0)
  byId('show-code').onclick = () => selectView(true)
  byId('show-theory').onclick = () => selectView(false)
  if (byId('how')) byId('how').onclick = () => selectView(false)
  selectView(location.hash !== '#theory')
  fullscreen(stage.closest('.player'))
  downloads(scene, code, url)
  player.seek(+poster)
  refresh()
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && play.getAttribute('aria-pressed') === 'true') player.pause()
    }).observe(stage)
  }
  bindPointer(stage, scene, settings, player, () => {
    amount.value = settings[key]
    refresh()
  })
}

const previews = new WeakMap()
function loadStage(stage) {
  if (previews.has(stage)) return
  const card = stage.closest('.lab-card')
  const init = card ? preview(stage, card) : workbench(stage)
  previews.set(stage, init)
  init.catch(error => {
    console.error(error)
    stage.textContent = 'Couldn’t load the demo. Refresh the page to try again.'
    stage.removeAttribute('aria-hidden')
  })
}
const visible = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting) loadStage(target)
    else previews.get(target)?.then(still => still(), () => {})
  }
})
for (const stage of document.querySelectorAll('.lab-stage')) {
  const card = stage.closest('.lab-card')
  if (!card || !visible) loadStage(stage)
  else {
    visible.observe(stage)
    card.addEventListener('focus', () => loadStage(stage), {once:true})
  }
}
