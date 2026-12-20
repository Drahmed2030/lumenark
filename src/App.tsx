import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import Landing from './pages/Landing'
import Play from './pages/Play'
import Lobby from './pages/Lobby'
import Studio from './pages/Studio'
import Verify from './pages/Verify'
import Pricing from './pages/Pricing'

export default function App() {
  return (
    <Routes>
      <Route path="/lobby" element={<Lobby />} />
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="/play" element={<Play />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="*" element={<Landing />} />
      </Route>
    </Routes>
  )
}
