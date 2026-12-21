// Play Land 목록용 표지. 게임의 원화·장면 합성과 한글 픽셀 글꼴을 그대로 사용한다.
;async () => {
  await document.fonts.load('700 88px Gal', 'K-입시')
  await document.fonts.load('22px Gal', 'Road to Univ')
  tableau = { place: 35, who: 'none', mood: 'kids', month: 3, age: 3, girl: 1, mom: 0 }
  paint(42)
  const gradient = pen.createLinearGradient(0, 0, 340, 0)
  gradient.addColorStop(0, '#1c193ded')
  gradient.addColorStop(0.56, '#341e4dc4')
  gradient.addColorStop(1, '#452e6330')
  pen.fillStyle = gradient
  pen.fillRect(0, 0, 560, 315)
  portrait('kids', 7, 325, 281, true)
  portrait('cheer', 3, 194, 254)
  function star(x, y, big = 0) {
    pen.fillStyle = '#ffefb9'
    pen.fillRect(x - 3 - big, y - 1, 8 + big * 2, 2)
    pen.fillRect(x, y - 4 - big, 2, 8 + big * 2)
    pen.fillRect(x - 1, y - 2, 4, 4)
  }
  star(22, 92)
  star(230, 81, 2)
  star(150, 60)
  star(270, 156, 1)
  star(516, 180, 1)
  star(51, 254, 2)
  const heart = ['.xx.xx.', 'xoxxxox', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...']
  heart.forEach((r, j) =>
    Array.from(r).forEach((a, i) => {
      if (a === '.') return
      spriteRect(
        124 + 4 * i,
        56 + 4 * j,
        4,
        4,
        a === 'o' ? '#fff6e7' : j > 2 ? '#fa6f68' : j === 0 ? '#ffce75' : '#ffaa80',
      )
    }),
  )
  pen.save()
  pen.font = '700 66px Gal'
  pen.lineJoin = 'round'
  pen.textAlign = 'center'
  const logo = 'K-입시'
  pen.fillStyle = '#261c36'
  pen.strokeStyle = '#261c36'
  pen.lineWidth = 10
  pen.strokeText(logo, 138, 166)
  pen.strokeText(logo, 138, 159)
  pen.fillStyle = '#b05145'
  pen.fillText(logo, 138, 166)
  pen.fillStyle = '#ffdb83'
  pen.fillText(logo, 138, 159)
  pen.fillStyle = '#25203b'
  pen.fillRect(40, 185, 195, 40)
  pen.fillRect(36, 189, 203, 32)
  pen.fillStyle = '#e7ad6a'
  pen.fillRect(44, 185, 187, 2)
  pen.fillRect(44, 223, 187, 2)
  pen.fillStyle = '#fff3da'
  pen.font = '22px Gal'
  pen.fillText('Road to Univ', 138, 214)
  pen.restore()
  const out = document.createElement('canvas')
  out.width = 1120
  out.height = 560
  const ctx = out.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(board, 0, 18, 560, 280, 0, 0, 1120, 560)
  return {
    card: out.toDataURL('image/webp', 0.93).split(',')[1],
    preview: out.toDataURL().split(',')[1],
  }
}
