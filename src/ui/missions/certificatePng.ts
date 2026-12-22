import { STAGES } from '../../data/stages'
import { showToast } from '../../state/ui'

export const SHORT_NAMES = ['Пароли', 'Съобщения', 'Лични данни', 'Измами', 'Сърфиране', 'Финал'] as const

const W = 1600
const H = 1130

const font = (weight: number, px: number) => `${weight} ${px}px Nunito, system-ui, sans-serif`

async function waitFonts(): Promise<void> {
  try {
    await document.fonts.load('900 60px Nunito')
    await document.fonts.load('800 30px Nunito')
    await document.fonts.ready
  } catch {
    /* falls back to system-ui */
  }
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
    return
  }
  ctx.moveTo(x + r, y)
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, 0)
  ctx.arc(x + w - r, y + h - r, r, 0, Math.PI / 2)
  ctx.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI)
  ctx.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5)
  ctx.closePath()
}

function draw(ctx: CanvasRenderingContext2D, o: { nick: string; date: string; xp: number; done: number[]; girl: boolean }) {
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#1e3468')
  bg.addColorStop(1, '#0e1a3c')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,235,150,${0.15 + ((i * 37) % 10) / 40})`
    ctx.fillRect((i * 241) % W, (i * 389) % H, 5, 5)
  }

  ctx.strokeStyle = '#ffd75a'
  ctx.lineWidth = 14
  ctx.strokeRect(40, 40, 1520, 1050)
  ctx.strokeStyle = 'rgba(255,215,90,.6)'
  ctx.lineWidth = 4
  ctx.strokeRect(68, 68, 1464, 994)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const text = (s: string, x: number, y: number, f: string, c: string) => {
    ctx.font = f
    ctx.fillStyle = c
    ctx.fillText(s, x, y)
  }
  text('🏆', 800, 170, font(900, 110), '#ffd75a')
  text(o.girl ? 'Сертификат — Кибер героиня' : 'Сертификат — Кибер герой', 800, 290, font(900, 96), '#ffd75a')
  text('Този сертификат се присъжда на', 800, 385, font(800, 38), '#cfe3ff')

  ctx.font = font(900, 120)
  const pw = Math.min(1300, ctx.measureText(o.nick).width + 140)
  roundedRect(ctx, (W - pw) / 2, 430, pw, 160, 40)
  ctx.fillStyle = 'rgba(255,215,90,.14)'
  ctx.fill()
  ctx.strokeStyle = '#ffd75a'
  ctx.lineWidth = 5
  ctx.stroke()
  text(o.nick, 800, 512, font(900, 120), '#ffffff')

  text('за победата над Глич и завършването на всички 6 етапа на Cyber Quest!', 800, 650, font(800, 36), '#cfe3ff')

  const gap = (W - 160) / 6
  STAGES.forEach((st, i) => {
    const cx = 80 + gap * (i + 0.5)
    const cy = 790
    const done = o.done.includes(st.id)
    ctx.beginPath()
    ctx.arc(cx, cy, 62, 0, Math.PI * 2)
    ctx.fillStyle = done ? st.color : '#3b4562'
    ctx.fill()
    ctx.lineWidth = 8
    ctx.strokeStyle = done ? '#ffffff' : '#6a7596'
    ctx.stroke()
    text(String(st.id), cx, cy + 3, font(900, 70), done ? '#14264f' : '#aeb9d6')
    text(SHORT_NAMES[i], cx, cy + 62 + 44, font(800, 30), '#ffffff')
  })

  text(`⭐ ${o.xp} XP`, 800, 975, font(900, 56), '#ffd75a')
  ctx.textAlign = 'left'
  text(`Дата: ${o.date}`, 130, 1040, font(800, 34), '#cfe3ff')
  ctx.textAlign = 'right'
  text('Cyber Quest 🤖', 1470, 1040, font(800, 34), '#cfe3ff')
}

export async function downloadCertificate(o: { nick: string; date: string; xp: number; done: number[]; girl: boolean }): Promise<void> {
  try {
    await waitFonts()
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no 2d context')
    draw(ctx, o)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
    if (!blob) throw new Error('no blob')
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sertifikat-kiber-geroy.png'
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  } catch {
    showToast('Неуспешно изтегляне — опитай пак.')
  }
}
