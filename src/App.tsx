import { useState } from 'react'
import TopNav from './components/layout/TopNav'
import Sidebar from './components/layout/Sidebar'
import SingleStoreView from './components/views/SingleStoreView'
import ChainOpsView from './components/views/ChainOpsView'
import ChainITView from './components/views/ChainITView'
import TrainingView from './components/views/TrainingView'
import DataModal from './components/modals/DataModal'
import SettingsModal from './components/modals/SettingsModal'
import ExportModal from './components/modals/ExportModal'
import CustomerModal from './components/modals/CustomerModal'
import { useAppState } from './context/AppStateContext'

export default function App() {
  const { activeView } = useAppState()
  const [customerOpen, setCustomerOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  const view = {
    single: <SingleStoreView />,
    ops: <ChainOpsView />,
    it: <ChainITView />,
    training: <TrainingView />,
  }[activeView]

  return (
    <div className="flex h-screen flex-col bg-[#F6F8FB]">
      <TopNav
        onOpenCustomers={() => setCustomerOpen(true)}
        onOpenData={() => setDataOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenExport={() => setExportOpen(true)}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="relative flex-1 overflow-y-auto bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.045),_transparent_55%)]">
          {view}
        </main>
      </div>
      {customerOpen && <CustomerModal onClose={() => setCustomerOpen(false)} />}
      {dataOpen && <DataModal onClose={() => setDataOpen(false)} />}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
      {exportOpen && <ExportModal onClose={() => setExportOpen(false)} />}
    </div>
  )
}
