import { useEffect, useState } from 'react'
import Timer from './components/Timer'
import Overlay from './components/Overlay'
import Settings from './components/Settings'
import './App.css'

function App(): React.JSX.Element {
  const [view, setView] = useState<'main' | 'overlay' | 'settings'>('main')

  useEffect(() => {
    // Determine view based on URL hash
    const hash = window.location.hash.slice(1)
    if (hash === 'overlay') {
      setView('overlay')
    } else if (hash === 'settings') {
      setView('settings')
    } else {
      setView('main')
    }

    // Listen for hash changes
    const handleHashChange = () => {
      const newHash = window.location.hash.slice(1)
      if (newHash === 'overlay') {
        setView('overlay')
      } else if (newHash === 'settings') {
        setView('settings')
      } else {
        setView('main')
      }
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  if (view === 'overlay') {
    return <Overlay />
  }

  if (view === 'settings') {
    return <Settings />
  }

  return <Timer />
}

export default App

