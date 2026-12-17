// Keep platform-specific install UI outside the game loop.
const el = id => document.getElementById(id)
const standalone = matchMedia('(display-mode: standalone)')
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const android = /Android/.test(navigator.userAgent)
const dialog = el('appInfo')
let promptEvent, registration, applying = false
let installed = standalone.matches || navigator.standalone === true
const hasWorker = 'serviceWorker' in navigator
let offline = 'Preparing offline play…'

function refresh() {
  const update = !!registration?.waiting
  el('install').querySelector('span').textContent = update ? 'Update' : installed ? 'App info' : 'Install'
  el('installTitle').textContent = update ? 'Update ready' : installed ? 'Divinity Games' : 'Install Divinity'
  el('accept').hidden = installed || update || !promptEvent
  el('apply').hidden = !update
  el('offline').textContent = offline
  const steps = el('installSteps')
  if (update) {
    steps.innerHTML = '<p>The next version is ready. Update from this menu to reload the game. Your saved story stays on this device.</p>'
  } else if (installed) {
    steps.innerHTML = '<p>Play solo or with a friend on one screen. Story progress and trophies are stored on this device.</p>'
  } else if (promptEvent) {
    steps.innerHTML = '<p>Launch the five trials in their own window from your device.</p>'
  } else if (ios) {
    steps.innerHTML = '<ol><li>Open this game in <b>Safari</b>.</li><li>Tap <b>Share</b> in the toolbar or More menu.</li><li>Choose <b>Add to Home Screen</b>. Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li></ol>'
  } else if (android) {
    steps.innerHTML = '<p>Open the menu in Chrome. Choose <b>Add to Home screen</b>, then <b>Install</b> if available.</p>'
  } else {
    steps.innerHTML = '<p>Choose the install icon in the address bar in Chrome or Edge. In Safari on Mac, choose <b>File → Add to Dock</b>.</p>'
  }
}
el('install').onclick = () => { refresh(); dialog.showModal() }
el('dismiss').onclick = () => dialog.close()
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  promptEvent = event
  refresh()
})
window.addEventListener('appinstalled', () => {
  installed = true
  promptEvent = null
  refresh()
})
el('accept').onclick = async () => {
  if (!promptEvent) return
  const current = promptEvent
  promptEvent = null
  el('accept').disabled = true
  try {
    await current.prompt()
    const result = await current.userChoice
    if (result.outcome === 'accepted') dialog.close()
  } catch { /* The browser menu remains available if the prompt was withdrawn. */ }
  finally { el('accept').disabled = false; refresh() }
}

const unavailable = 'Offline play is unavailable. Stay connected to play.'
function verify(worker) {
  if (!worker) return
  const channel = new MessageChannel()
  channel.port1.onmessage = ({data}) => {
    channel.port1.close()
    offline = data ? 'All five trials are ready offline.' : unavailable
    refresh()
  }
  worker.postMessage('CHECK_OFFLINE', [channel.port2])
}
function watch(worker) {
  if (!worker) return
  const onState = () => {
    if (worker.state === 'activated') verify(worker)
    if (worker.state === 'redundant' && !registration.active) offline = unavailable
    refresh()
  }
  worker.addEventListener('statechange', onState)
  onState()
}
el('apply').onclick = () => {
  if (!registration?.waiting) return refresh()
  applying = true
  el('apply').disabled = true
  registration.waiting.postMessage('APPLY_UPDATE')
}
async function prepare() {
  if (!hasWorker) { offline = unavailable; refresh(); return }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Never interrupt a live match in another tab.
    if (applying) location.reload()
    else verify(navigator.serviceWorker.controller)
  })
  try {
    registration = await navigator.serviceWorker.register('/sw.js', {updateViaCache:'none'})
    registration.addEventListener('updatefound', () => watch(registration.installing))
    watch(registration.installing)
    watch(registration.waiting)
    watch(registration.active)
    window.addEventListener('online', () => registration.update().catch(()=>{}))
  } catch {
    offline = unavailable
    verify(navigator.serviceWorker.controller)
  }
  refresh()
}
refresh()
prepare()
