// 오프라인 저장을 켠다. 웹에 올린 판에만 들어간다(web.mjs 가 게임 스크립트 끝에 붙인다).
if (isSecureContext && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  const once = (name) => new Promise((ok) => addEventListener(name, ok, { once: true })),
    drawn = once('artdone')
  // 스크립트와 글꼴과 표지가 온 다음에 등록한다. 그 뒤로 부르는 그림은 지나가면서 담기므로 두 번 받지 않는다.
  ;(document.readyState === 'complete' ? Promise.resolve() : once('load'))
    // 끊긴 채로 열었으면 등록할 파일을 받을 수 없다. 다음에 이어졌을 때 한다.
    .then(() => (navigator.onLine === false ? Promise.reject() : navigator.serviceWorker.register('./sw.js')))
    .then(async (on) => {
      await drawn
      // 허브의 서비스 워커를 이미 가진 사람이 있다. serviceWorker.ready 는 그쪽을 줄 수 있어서 방금 등록한 것을 직접 기다린다.
      const worker = on.active || on.waiting || on.installing
      while (worker.state !== 'activated' && worker.state !== 'redundant')
        await new Promise((ok) => worker.addEventListener('statechange', ok, { once: true }))
      // 게임이 그림을 다 불렀으니 빠진 것을 채우라고 한다. 게임이 부른 차례를 그대로 넘긴다.
      if (!navigator.connection?.saveData)
        worker.postMessage({ kind: 'fill', first: Object.keys(gallery).map((name) => packedArt[name]).filter(Boolean) })
    })
    .catch(() => {})
}
