import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import SignatureIntro from './components/SignatureIntro'
import Landing from './pages/Landing'
import Play from './pages/Play'
import Lobby from './pages/Lobby'
import Studio from './pages/Studio'
import Verify from './pages/Verify'
import Pricing from './pages/Pricing'
import Arenas from './pages/Arenas'
import Matchday from './pages/Matchday'
import Passport from './pages/Passport'
import Pass from './pages/Pass'

export default function App() {
  return (
    <>
      <SignatureIntro />
      <Routes>
        <Route path="/lobby" element={<Lobby />} />
        <Route element={<Layout />}>
          <Route index element={<Landing />} />
          <Route path="/arenas" element={<Arenas />} />
          <Route path="/matchday" element={<Matchday />} />
          <Route path="/passport" element={<Passport />} />
          <Route path="/pass" element={<Pass />} />
          <Route path="/play" element={<Play />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="*" element={<Landing />} />
        </Route>
      </Routes>
    </>
  )
}
