import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, HelpCircle, Home, RotateCcw, Settings, Shuffle, Volume2, VolumeX } from 'lucide-react'
import './App.css'
import { buildRandomBoard, canPlace, countHits, isHit, keyOf, type PlayerBoard, type Point, type Seal } from './game'
import { SealIllustration } from './Seal'

type Screen = 'home' | 'placement' | 'handover' | 'search' | 'winner' | 'rules' | 'settings'
type Settings = { player1: string; player2: string; sound: boolean; music: boolean; animations: boolean; boardSize: number }

const defaultSettings: Settings = { player1: 'Spieler 1', player2: 'Spieler 2', sound: true, music: false, animations: true, boardSize: 10 }

function loadSettings(): Settings {
  try { const saved = localStorage.getItem('robben-settings'); return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings } catch { return defaultSettings }
}

function BackButton({ onBack }: { onBack: () => void }) {
  return <button className="icon-button" aria-label="Zurück" onClick={onBack}><ArrowLeft size={22}/></button>
}

export function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [screen, setScreen] = useState<Screen>('home')
  const [placingPlayer, setPlacingPlayer] = useState<0 | 1>(0)
  const [boards, setBoards] = useState<[PlayerBoard, PlayerBoard]>([
    { seals: [], shots: [] }, { seals: [], shots: [] },
  ])
  const [activePlayer, setActivePlayer] = useState<0 | 1>(0)
  const [selectedSealId, setSelectedSealId] = useState<number | null>(null)
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal')
  const [hoverCell, setHoverCell] = useState<Point | null>(null)
  const [message, setMessage] = useState('')
  const [pendingShot, setPendingShot] = useState<{ result: 'hit' | 'miss'; point: Point } | null>(null)
  const [handoverMode, setHandoverMode] = useState<'placement' | 'search'>('placement')
  const [handoverPlayer, setHandoverPlayer] = useState<0 | 1>(0)

  useEffect(() => { localStorage.setItem('robben-settings', JSON.stringify(settings)) }, [settings])

  const playerNames: [string, string] = [settings.player1, settings.player2]

  function playTone(kind: 'hit' | 'miss' | 'start') {
    if (!settings.sound) return
    try {
      const AudioContextClass = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioContextClass) return
      const context = new AudioContextClass()
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.connect(gain); gain.connect(context.destination)
      oscillator.frequency.value = kind === 'hit' ? 620 : kind === 'start' ? 440 : 180
      oscillator.type = kind === 'hit' ? 'sine' : 'triangle'
      gain.gain.setValueAtTime(0.12, context.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + (kind === 'hit' ? 0.25 : 0.18))
      oscillator.start(); oscillator.stop(context.currentTime + (kind === 'hit' ? 0.25 : 0.18))
      oscillator.addEventListener('ended', () => void context.close(), { once: true })
    } catch { /* Audio is optional */ }
  }

  function resetGame() {
    const player1Seals = buildRandomBoard(settings.boardSize)
    const player2Seals = buildRandomBoard(settings.boardSize)
    setBoards([
      { seals: player1Seals, shots: [] },
      { seals: player2Seals, shots: [] },
    ])
    setPlacingPlayer(0)
    setActivePlayer(0)
    setSelectedSealId(null)
    setOrientation('horizontal')
    setHoverCell(null)
    setPendingShot(null)
    setMessage('Alle sechs Robben liegen bereits auf dem Feld. Tippe eine Robbe an und verschiebe sie.')
    setScreen('placement')
  }

  function randomPlace(player: 0 | 1) {
    const seals = buildRandomBoard(settings.boardSize)
    setBoards((previous) => previous.map((board, index) => index === player ? { ...board, seals } : board) as [PlayerBoard, PlayerBoard])
    setSelectedSealId(null)
    setHoverCell(null)
    setMessage(seals.length === 6 ? 'Die sechs Robben wurden neu verteilt!' : 'Die Zufallsplatzierung konnte nicht abgeschlossen werden.')
  }

  function previewCells(point: Point): Point[] {
    const selected = boards[placingPlayer].seals.find((seal) => seal.id === selectedSealId)
    if (!selected) return []
    return Array.from({ length: selected.size }, (_, offset) => ({
      row: point.row + (orientation === 'vertical' ? offset : 0),
      col: point.col + (orientation === 'horizontal' ? offset : 0),
    }))
  }

  const selectedSeal = boards[placingPlayer].seals.find((seal) => seal.id === selectedSealId)
  const preview = hoverCell ? previewCells(hoverCell) : []
  const previewValid = selectedSeal
    ? preview.length > 0 && canPlace(preview, settings.boardSize, boards[placingPlayer].seals.filter((seal) => seal.id !== selectedSealId))
    : false

  function placeSeal(point: Point) {
    const board = boards[placingPlayer]

    if (selectedSealId !== null) {
      const cells = previewCells(point)
      const selected = board.seals.find((seal) => seal.id === selectedSealId)
      if (!selected) { setSelectedSealId(null); return }
      const otherSeals = board.seals.filter((seal) => seal.id !== selectedSealId)
      if (!canPlace(cells, settings.boardSize, otherSeals)) {
        setMessage('Hier ist kein Platz – Robbe nicht verschoben.')
        return
      }
      setBoards((previous) => {
        const next = previous.map((item) => ({ ...item, seals: [...item.seals], shots: [...item.shots] })) as [PlayerBoard, PlayerBoard]
        next[placingPlayer].seals = next[placingPlayer].seals.map((seal) => seal.id === selectedSealId ? { ...seal, cells } : seal)
        return next
      })
      setSelectedSealId(null)
      setHoverCell(null)
      setMessage('Die Robbe wurde verschoben!')
      return
    }

    const clickedSeal = board.seals.find((seal) => seal.cells.some((cell) => cell.row === point.row && cell.col === point.col))
    if (!clickedSeal) {
      setMessage('Tippe zuerst auf eine Robbe und danach auf ein neues Feld.')
      return
    }

    setSelectedSealId(clickedSeal.id)
    setOrientation(clickedSeal.cells.length > 1
      ? clickedSeal.cells[1].row !== clickedSeal.cells[0].row ? 'vertical' : 'horizontal'
      : 'horizontal')
    setHoverCell(clickedSeal.cells[0])
    setMessage(`Robbe mit ${clickedSeal.size} Feld${clickedSeal.size === 1 ? '' : 'ern'} ausgewählt. Verschieben oder drehen!`)
  }

  function rotateSelected() {
    if (selectedSealId === null) {
      setMessage('Tippe zuerst eine Robbe auf dem Spielfeld an.')
      return
    }
    const selected = boards[placingPlayer].seals.find((seal) => seal.id === selectedSealId)
    if (!selected) return
    if (selected.size === 1) {
      setMessage('Eine einzelne Robbe benötigt keine Drehung.')
      return
    }

    const nextOrientation = orientation === 'horizontal' ? 'vertical' : 'horizontal'
    const anchor = selected.cells[0]
    const cells = Array.from({ length: selected.size }, (_, offset) => ({
      row: anchor.row + (nextOrientation === 'vertical' ? offset : 0),
      col: anchor.col + (nextOrientation === 'horizontal' ? offset : 0),
    }))
    const otherSeals = boards[placingPlayer].seals.filter((seal) => seal.id !== selectedSealId)

    if (!canPlace(cells, settings.boardSize, otherSeals)) {
      setMessage('Die Robbe passt dort gedreht nicht hin.')
      return
    }

    setBoards((previous) => {
      const next = previous.map((item) => ({ ...item, seals: [...item.seals], shots: [...item.shots] })) as [PlayerBoard, PlayerBoard]
      next[placingPlayer].seals = next[placingPlayer].seals.map((seal) => seal.id === selectedSealId ? { ...seal, cells } : seal)
      return next
    })
    setOrientation(nextOrientation)
    setHoverCell(anchor)
    setMessage('Die Robbe wurde gedreht!')
  }

  function finishPlacement() {
    if (boards[placingPlayer].seals.length !== 6) return
    if (placingPlayer === 0) {
      setHandoverMode('placement')
      setScreen('handover'); setPlacingPlayer(1)
    } else {
      setHandoverMode('search'); setHandoverPlayer(0); setActivePlayer(0); setScreen('handover')
      playTone('start')
    }
  }

  function continueAfterHandover() {
    if (handoverMode === 'placement') setScreen('placement')
    else { setActivePlayer(handoverPlayer); setScreen('search') }
  }

  function shoot(point: Point) {
    if (pendingShot) return
    const defender: 0 | 1 = activePlayer === 0 ? 1 : 0
    const board = boards[defender]
    if (board.shots.some((shot) => keyOf(shot) === keyOf(point))) return
    const hit = isHit(board.seals, point)
    setBoards((previous) => {
      const next = previous.map((item) => ({ ...item, seals: [...item.seals], shots: [...item.shots] })) as [PlayerBoard, PlayerBoard]
      next[defender].shots.push(point)
      return next
    })
    setPendingShot({ result: hit ? 'hit' : 'miss', point })
    setMessage(hit ? 'Juhu! Eine Robbe gefunden!' : 'Hier ist leider keine Robbe!')
    playTone(hit ? 'hit' : 'miss')
  }

  function continueSearch() {
    if (!pendingShot) return
    if (pendingShot.result === 'hit') {
      const defender: 0 | 1 = activePlayer === 0 ? 1 : 0
      const defenderBoard = boards[defender]
      const found = countHits(defenderBoard.seals, defenderBoard.shots)
      if (found === defenderBoard.seals.reduce((sum, seal) => sum + seal.size, 0)) {
        setScreen('winner')
      } else {
        setMessage('Treffer! Du darfst weitersuchen.')
      }
      setPendingShot(null)
      return
    }

    const nextPlayer: 0 | 1 = activePlayer === 0 ? 1 : 0
    setPendingShot(null)
    setMessage('')
    setHandoverMode('search')
    setHandoverPlayer(nextPlayer)
    setScreen('handover')
  }

  useEffect(() => {
    if (!pendingShot) return
    const timeout = window.setTimeout(continueSearch, pendingShot.result === 'hit' ? 850 : 650)
    return () => window.clearTimeout(timeout)
  }, [pendingShot, activePlayer, boards])

  const winnerIndex = useMemo(() => {
    if (screen !== 'winner') return null
    return activePlayer
  }, [screen, activePlayer])

  if (screen === 'home') return (
    <main className="app-shell home-screen">
      <div className="bubbles" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <section className="hero-card">
        <div className="seal-hero"><SealIllustration/></div>
        <h1>🦭 Robben-Rallye</h1>
        <p className="subtitle">Finde alle Robben deines Gegners!</p>
        <div className="home-player-names">
          <label><span>Spieler 1</span><input value={settings.player1} maxLength={18} autoComplete="nickname" onChange={(e) => setSettings({ ...settings, player1: e.target.value })}/></label>
          <label><span>Spieler 2</span><input value={settings.player2} maxLength={18} autoComplete="nickname" onChange={(e) => setSettings({ ...settings, player2: e.target.value })}/></label>
        </div>
        <button className="primary-button" onClick={() => {
          setSettings((current) => ({
            ...current,
            player1: current.player1.trim() || 'Spieler 1',
            player2: current.player2.trim() || 'Spieler 2',
          }))
          resetGame(); playTone('start')
        }}>Spiel starten</button>
        <div className="secondary-row">
          <button className="soft-button" onClick={() => setScreen('rules')}><HelpCircle size={20}/> Spielregeln</button>
          <button className="soft-button" onClick={() => setScreen('settings')}><Settings size={20}/> Einstellungen</button>
        </div>
        <button className="sound-button" aria-label="Sound umschalten" onClick={() => setSettings((s) => ({ ...s, sound: !s.sound }))}>{settings.sound ? <Volume2/> : <VolumeX/>}</button>
      </section>
    </main>
  )

  if (screen === 'rules') return (
    <main className="app-shell"><header className="topbar"><BackButton onBack={() => setScreen('home')}/><h2>Spielregeln</h2><span/></header>
      <section className="panel rules-panel"><ol><li>Jeder Spieler versteckt sechs Robben auf seinem Spielfeld.</li><li>Die Robben sind unterschiedlich groß: zweimal 1 Feld, zweimal 2 Felder und zweimal 3 Felder.</li><li>Danach suchen beide Spieler abwechselnd die Robben des anderen.</li><li>Jeder Treffer bringt dich näher ans Ziel.</li><li>Wer zuerst alle gegnerischen Felder findet, gewinnt!</li></ol></section>
    </main>
  )

  if (screen === 'settings') return (
    <main className="app-shell"><header className="topbar"><BackButton onBack={() => setScreen('home')}/><h2>Einstellungen</h2><span/></header>
      <section className="panel settings-panel">
        <label>Spieler 1<input value={settings.player1} maxLength={18} onChange={(e) => setSettings({ ...settings, player1: e.target.value || 'Spieler 1' })}/></label>
        <label>Spieler 2<input value={settings.player2} maxLength={18} onChange={(e) => setSettings({ ...settings, player2: e.target.value || 'Spieler 2' })}/></label>
        <div className="toggle-row"><span>Soundeffekte</span><button className={`toggle ${settings.sound ? 'on' : ''}`} onClick={() => setSettings({ ...settings, sound: !settings.sound })}><i/></button></div>
        <div className="toggle-row"><span>Musik</span><button className={`toggle ${settings.music ? 'on' : ''}`} onClick={() => setSettings({ ...settings, music: !settings.music })}><i/></button></div>
        <div className="toggle-row"><span>Animationen</span><button className={`toggle ${settings.animations ? 'on' : ''}`} onClick={() => setSettings({ ...settings, animations: !settings.animations })}><i/></button></div>
        <label>Spielfeldgröße<select value={settings.boardSize} onChange={(e) => setSettings({ ...settings, boardSize: Number(e.target.value) })}><option value="8">8 × 8</option><option value="10">10 × 10</option><option value="12">12 × 12</option></select></label>
      </section>
    </main>
  )

  if (screen === 'handover') return (
    <main className="app-shell handover-screen"><section className="handover-card"><SealIllustration/><h1>{handoverMode === 'placement' ? `Super! ${playerNames[0]} hat seine Robben versteckt.` : `${playerNames[handoverPlayer]} ist gleich dran!`}</h1><p>{handoverMode === 'placement' ? `Gib das Handy jetzt an ${playerNames[1]} weiter!` : 'Gib das Handy weiter und halte die gegnerischen Robben geheim.'}</p><button className="primary-button" onClick={continueAfterHandover}>Weitergeben</button></section></main>
  )

  if (screen === 'winner') return (
    <main className="app-shell home-screen"><div className="confetti" aria-hidden="true">{Array.from({length: 18}, (_, i) => <i key={i}/>)}</div><section className="winner-card"><SealIllustration party/><h1>🎉 Juhu! {winnerIndex === null ? '' : playerNames[winnerIndex]} hat gewonnen!</h1>
      <div className="stats"><div><strong>{boards[winnerIndex === 0 ? 1 : 0].shots.length}</strong><span>Versuche</span></div><div><strong>{countHits(boards[winnerIndex === 0 ? 1 : 0].seals, boards[winnerIndex === 0 ? 1 : 0].shots)}</strong><span>Treffer</span></div><div><strong>{boards[winnerIndex === 0 ? 1 : 0].shots.length - countHits(boards[winnerIndex === 0 ? 1 : 0].seals, boards[winnerIndex === 0 ? 1 : 0].shots)}</strong><span>Fehlversuche</span></div></div>
      <button className="primary-button" onClick={resetGame}><RotateCcw size={20}/> Noch einmal spielen</button><button className="soft-button" onClick={() => setScreen('home')}><Home size={20}/> Hauptmenü</button>
    </section></main>
  )

  if (screen === 'placement') {
    const board = boards[placingPlayer]
    return (
      <main className="app-shell game-screen"><header className="topbar game-topbar"><div><span>Robben verstecken</span><h2>{playerNames[placingPlayer]}</h2></div></header>
        <section className="game-panel"><Board boardSize={settings.boardSize} mode="placement" seals={board.seals} shots={[]} preview={preview} previewValid={previewValid} selectedSealId={selectedSealId} onHover={setHoverCell} onCell={placeSeal}/>
          <div className="placement-controls"><div className="seal-picker">{board.seals.map((seal) => <button key={seal.id} className={selectedSealId === seal.id ? 'selected' : ''} onClick={() => { setSelectedSealId(seal.id); setOrientation(seal.cells.length > 1 ? seal.cells[1].row !== seal.cells[0].row ? 'vertical' : 'horizontal' : 'horizontal'); setHoverCell(seal.cells[0]); setMessage(`Robbe mit ${seal.size} Feld${seal.size === 1 ? '' : 'ern'} ausgewählt.`) }}><span>🦭</span>{seal.size}</button>)}</div><button className="turn-button" onClick={rotateSelected}>Robbe drehen</button></div>
          <p className="game-message">{message || 'Alle sechs Robben sind bereit!'}</p><div className="action-row"><button className="soft-button" onClick={() => randomPlace(placingPlayer)}><Shuffle size={19}/> Neu verteilen</button><button className="primary-button small" onClick={finishPlacement}>Fertig</button></div>
        </section>
      </main>
    )
  }

  if (screen === 'search') {
    const defender: 0 | 1 = activePlayer === 0 ? 1 : 0
    const defenderBoard = boards[defender]
    return (
      <main className="app-shell game-screen"><header className="topbar game-topbar"><div><span>{playerNames[activePlayer]} ist am Zug</span><h2>Robben-Jagd</h2></div><strong>{countHits(defenderBoard.seals, defenderBoard.shots)}/{defenderBoard.seals.reduce((sum, seal) => sum + seal.size, 0)}</strong></header>
        <section className="game-panel"><Board boardSize={settings.boardSize} mode="search" seals={defenderBoard.seals} shots={defenderBoard.shots} preview={[]} previewValid={false} onHover={() => undefined} onCell={shoot} activeShot={pendingShot?.point ?? null}/>
          {pendingShot ? <div className={`shot-result ${pendingShot.result}`}><SealIllustration/><h2>{message}</h2></div> : <p className="game-message"><strong>{playerNames[activePlayer]}</strong> ist am Zug – suche ein Feld aus.</p>}
        </section>
      </main>
    )
  }

  return null
}

type BoardProps = { boardSize: number; mode: 'placement' | 'search'; seals: Seal[]; shots: Point[]; preview: Point[]; previewValid: boolean; selectedSealId?: number | null; onHover: (point: Point | null) => void; onCell: (point: Point) => void; activeShot?: Point | null }

function Board({ boardSize, mode, seals, shots, preview, previewValid, selectedSealId = null, onHover, onCell, activeShot }: BoardProps) {
  const occupied = new Set(seals.flatMap((seal) => seal.cells.map(keyOf)))
  const shotKeys = new Set(shots.map(keyOf))
  const previewKeys = new Set(preview.map(keyOf))
  const selectedSeal = selectedSealId === null ? null : seals.find((seal) => seal.id === selectedSealId)
  const selectedKeys = new Set(selectedSeal?.cells.map(keyOf) ?? [])
  return <div className="board" style={{
    gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${boardSize}, minmax(0, 1fr))`,
  }}>{Array.from({ length: boardSize * boardSize }, (_, index) => { const point = { row: Math.floor(index / boardSize), col: index % boardSize }; const key = keyOf(point); const placed = occupied.has(key); const selected = selectedKeys.has(key); const shot = shotKeys.has(key); const active = activeShot && keyOf(activeShot) === key; const previewed = previewKeys.has(key); return <button key={key} className={`cell ${placed && mode === 'placement' ? 'placed' : ''} ${selected ? 'selected-seal' : ''} ${shot ? 'shot' : ''} ${shot && placed ? 'hit' : ''} ${previewed ? previewValid ? 'preview-valid' : 'preview-invalid' : ''} ${active ? 'active-shot' : ''}`} onMouseEnter={() => onHover(point)} onMouseLeave={() => onHover(null)} onClick={() => onCell(point)} aria-label={`Feld ${point.row + 1}, ${point.col + 1}`}>{shot && placed ? <span className="seal-hit">🦭</span> : shot ? <span className="bubble">○</span> : placed && mode === 'placement' ? <span className="seal-mini">🦭</span> : null}</button> })}</div>
}

export default App
