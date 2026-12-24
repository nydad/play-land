// 오래된 아이폰(iOS 15, 16)에 없는 기능을 채운다. 있는 브라우저에서는 아무것도 바꾸지 않는다. 맨 먼저 불러야 한다.
'use strict'
;(() => {
  // 원래 기능처럼 for…in 에 잡히지 않게 단다.
  const lend = (home, name, value) =>
    home && !(name in home) && Object.defineProperty(home, name, { value, writable: true, configurable: true })
  const at = function (n) {
    n = Math.trunc(n) || 0
    return this[n < 0 ? this.length + n : n]
  }
  // iOS 15.4 부터 있는 것
  for (const kind of [Array, String, Float32Array, Uint8ClampedArray]) lend(kind.prototype, 'at', at)
  lend(Array.prototype, 'findLastIndex', function (fits, self) {
    let i = this.length - 1
    while (i >= 0 && !fits.call(self, this[i], i, this)) i--
    return i
  })
  lend(Array.prototype, 'findLast', function (fits, self) {
    return this[this.findLastIndex(fits, self)]
  })
  lend(Object, 'hasOwn', (o, name) => Object.prototype.hasOwnProperty.call(o, name))
  // 저장할 수 있는 것만 베낀다. JSON 을 거치면 undefined 가 null 이 되거나 사라져 셈이 달라진다.
  const copy = (v) => {
    if (!v || typeof v !== 'object') {
      if (typeof v === 'function') throw new TypeError('함수는 베낄 수 없다')
      return v
    }
    if (Array.isArray(v)) return v.map(copy)
    if (v instanceof Set) return new Set([...v].map(copy))
    if (v instanceof Map) return new Map([...v].map(([k, x]) => [copy(k), copy(x)]))
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]))
  }
  lend(globalThis, 'structuredClone', copy)
  // iOS 16 부터 있는 것
  lend(Array.prototype, 'toSorted', function (by) {
    return [...this].sort(by)
  })
  lend(Array.prototype, 'toReversed', function () {
    return [...this].reverse()
  })
  if (typeof CanvasRenderingContext2D === 'undefined') return
  lend(CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, w, h, r = 0) {
    r = Math.min(+r || 0, w / 2, h / 2)
    this.moveTo(x + r, y)
    this.arcTo(x + w, y, x + w, y + h, r)
    this.arcTo(x + w, y + h, x, y + h, r)
    this.arcTo(x, y + h, x, y, r)
    this.arcTo(x, y, x + w, y, r)
    this.closePath()
  })
  // iOS 15 는 @container 를 몰라 좁은 칸에 맞춘 모양이 통째로 빠지고, 방향 카드가 실처럼 가늘어진다.
  // 휴대폰에서는 칸이 화면보다 30px 안팎 좁을 뿐이라, 화면 폭을 재는 @media 로 바꿔 끼운다.
  if (!CSS.supports('container-type', 'inline-size'))
    for (const link of document.querySelectorAll('link[rel="stylesheet"]'))
      fetch(link.href)
        .then((r) => r.text())
        .then((text) => {
          if (!text.includes('@container')) return
          const sheet = document.createElement('style')
          sheet.textContent = text
            .replace(/@container [\w-]* ?\(max-width: ?(\d+)px\)/g, (_, n) => `@media (max-width:${+n + 30}px)`)
            .replace(/([\d.]+)cqw/g, (_, n) => (n * 0.92).toFixed(1) + 'vw')
          link.replaceWith(sheet)
        })
        .catch(() => {})
  // <dialog> 는 iOS 15.4 부터다. 그 전에는 open 속성과 뒤를 덮는 막으로 흉내 낸다. 모양은 style.css 의 .oldPop 이 맡는다.
  if (typeof HTMLDialogElement !== 'undefined') return
  const root = document.documentElement,
    pop = document.getElementById('pop')
  root.classList.add('oldPop')
  if (!pop) return
  let back = null
  Object.defineProperty(pop, 'open', { get: () => pop.hasAttribute('open') })
  pop.showModal = () => {
    back = document.activeElement
    pop.setAttribute('open', '')
    root.classList.add('popped')
    pop.querySelector('button')?.focus({ preventScroll: true })
  }
  pop.close = () => {
    if (!pop.open) return
    pop.removeAttribute('open')
    root.classList.remove('popped')
    if (back?.isConnected) back.focus({ preventScroll: true })
    pop.dispatchEvent(new Event('close'))
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop.open && pop.dispatchEvent(new Event('cancel', { cancelable: true }))) pop.close()
  })
})()
