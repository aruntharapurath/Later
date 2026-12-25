import { Navigate, Route, Routes, useMatch } from 'react-router-dom'
import DonePrompt from './components/DonePrompt'
import Festive from './components/Festive'
import SideMenu from './components/SideMenu'
import TabBar from './components/TabBar'
import Toast from './components/Toast'
import { useStore } from './data/store'
import { StoreScope } from './data/together'
import { usePalette } from './lib/theme'
import BoardPage from './pages/Board'
import CalendarPage from './pages/Calendar'
import FriendsPage from './pages/Friends'
import GroupPage from './pages/Group'
import Home from './pages/Home'
import InvitationPage from './pages/Invitation'
import Save from './pages/Save'
import Review from './pages/Review'
import Settings from './pages/Settings'
import SharedPage from './pages/Shared'
import SignIn from './pages/SignIn'
import TogetherPage from './pages/Together'
import TogetherGroupPage from './pages/TogetherGroup'

export default function App() {
  const { status } = useStore()
  // The Christmas theme has its own artwork, so a change of theme redraws every page.
  usePalette()
  const shared = useMatch('/shared/:id')
  const invitation = useMatch('/friend/:id')
  const together = useMatch('/together/:id')

  // These two work for anyone with the link, signed in or not.
  if (shared) {
    return (
      <div className="app">
        <SharedPage key={shared.params.id} id={shared.params.id!} />
      </div>
    )
  }

  if (invitation) {
    return (
      <div className="app">
        <InvitationPage key={invitation.params.id} id={invitation.params.id!} />
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="app">
        <p className="splash">Later</p>
      </div>
    )
  }

  if (status === 'signedOut') {
    return (
      <div className="app">
        <SignIn />
      </div>
    )
  }

  return (
    <div className="app app-main">
      <SideMenu />
      <StoreScope boardId={together?.params.id}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/group/:id" element={<GroupPage />} />
          <Route path="/board/:id" element={<BoardPage />} />
          <Route path="/together" element={<TogetherPage />} />
          <Route path="/together/:id" element={<BoardPage key={together?.params.id} />} />
          <Route path="/together/group/:id" element={<TogetherGroupPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/save" element={<Save />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/friends" element={<FriendsPage />} />
          <Route path="/review" element={<Review />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <div className="bottom-stack">
          <Toast />
          <DonePrompt />
        </div>
        <TabBar />
        <Festive show="finish" />
      </StoreScope>
    </div>
  )
}
