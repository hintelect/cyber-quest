import audit from 'virtual:license-audit'
import { Fragment, type CSSProperties } from 'react'
import { closeModal, openModal } from '../state/ui'
import { Backdrop, Btn } from './Modals'

const LINK = '#cfe3ff'
const ROW: CSSProperties = { fontSize: '.85em', overflowWrap: 'anywhere', padding: '.4em 0', borderTop: '1px solid rgba(255,255,255,.15)' }
const H3: CSSProperties = { fontSize: '1.1em', margin: '1em 0 .3em' }
const LIST: CSSProperties = { listStyle: 'none', margin: 0, padding: 0 }

// Backtick spans become <code>; every other character is kept.
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) => (
        <Fragment key={i}>{i % 2 === 1 ? <code>{part}</code> : part}</Fragment>
      ))}
    </>
  )
}

function Source({ text }: { text: string }) {
  const t = text.trim()
  if (/^https?:\/\/\S+$/.test(t)) {
    return (
      <a href={t} target="_blank" rel="noopener noreferrer" style={{ color: LINK }}>
        {t}
      </a>
    )
  }
  return <Inline text={text} />
}

export function AboutModal() {
  return (
    <Backdrop title="За играта" wide>
      <Btn tone="ghost" autoFocus onClick={() => openModal('settings')}>
        Назад
      </Btn>
      <section>
        <h3 style={H3}>Автори</h3>
        <div>The Hintelect Authors</div>
      </section>
      <section>
        <h3 style={H3}>Контакт и възражения за права</h3>
        <a href="mailto:contact@hintelect.com" style={{ color: LINK }}>
          contact@hintelect.com
        </a>
      </section>
      <section>
        <h3 style={H3}>Ресурси (графика, модели, шрифт, звук)</h3>
        <ul style={LIST}>
          {audit.assets.map((a, i) => (
            <li key={i} style={ROW}>
              <b>
                <Inline text={a.asset} />
              </b>
              <div>Лиценз: {a.license}</div>
              <div>
                Задължително указване на авторство: <Inline text={a.attribution} />
              </div>
              <div>
                Източник: <Source text={a.source} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3 style={H3}>Библиотеки (npm)</h3>
        <ul style={LIST}>
          {audit.npm.map((n, i) => (
            <li key={i} style={ROW}>
              <b>
                <Inline text={n.name} /> {n.version}
              </b>{' '}
              — {n.license}
              <div>
                <Inline text={n.copyright} />
              </div>
              <div>({n.scope})</div>
            </li>
          ))}
        </ul>
      </section>
      {/* Emitted by scripts/third-party-licenses-plugin.ts at build time, so it 404s under `vite dev`. */}
      <a
        href={`${import.meta.env.BASE_URL}third-party-licenses.txt`}
        target="_blank"
        rel="noopener noreferrer"
        style={{ display: 'block', margin: '1em 0', textAlign: 'center', color: LINK }}
      >
        Пълни текстове на лицензите
      </a>
      <Btn onClick={() => closeModal()}>Затвори</Btn>
    </Backdrop>
  )
}
