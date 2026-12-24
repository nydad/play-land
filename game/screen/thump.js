'use strict'
// 떨림. 크게 달라진 순간에만 손에 짧게 울린다.
//   thump('light')  고른 일이 잘된 때, 가볍게 한 번     thump('heavy')  크게 좋아진 때, 묵직하게 한 번
//   thump('beat')   얼굴을 보기 전, 시험지를 받기 전    thump('long')   합격한 날에만
//   thump.on() thump.set(true) thump.able()  메뉴에서 켜고 끈다. 떨지 못하는 기기에는 그 단추가 없다
// 불합격, 아픈 이야기, 글 넘기기에는 부르지 않는다. 아이폰 웹에는 떨림이 없어서 소리와 움직임만으로도 알 수 있어야 한다.
{
  const key = 'kipsi-thump',
    // 웹은 밀리초(울림, 쉼, 울림 …)로 적고, 앱은 세기의 이름으로 부른다.
    ways = { light: [12, 'LIGHT'], heavy: [38, 'HEAVY'], beat: [[14, 110, 14], 'MEDIUM'], long: [[30, 60, 30, 60, 160], 'HEAVY'] },
    // 앱에서는 @capacitor/haptics 를 쓴다. 아이패드는 그 도구가 있어도 떨리지 않아서 없는 것으로 친다.
    still = () => globalThis.Capacitor?.getPlatform?.() === 'ios' && Math.min(screen.width, screen.height) >= 700,
    native = () => globalThis.Capacitor?.Plugins?.Haptics,
    able = () => !still() && (!!native() || (typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches)),
    on = () => read(key, true) !== false
  function thump(kind = 'light') {
    const way = ways[kind]
    if (!way || !able() || !on() || document.hidden) return false
    const app = native()
    try {
      if (!app) return navigator.vibrate(way[0])
      const hit = () => app.impact({ style: way[1] })?.catch?.(() => {})
      hit()
      if (kind === 'beat') setTimeout(hit, 130)
      if (kind === 'long') app.vibrate?.({ duration: 320 })?.catch?.(() => {})
      return true
    } catch {
      return false
    }
  }
  thump.on = on
  thump.able = able
  thump.set = (to) => {
    put(key, !!to)
    if (to) thump('heavy')
  }
  globalThis.thump = thump
}
