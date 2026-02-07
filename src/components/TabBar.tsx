type TabKey = 'map' | 'learn' | 'visualize'

type TabBarProps = {
  active: TabKey
  onChange: (value: TabKey) => void
}

const tabs: { key: TabKey; label: string }[] = [
  { key: 'map', label: 'Map' },
  { key: 'learn', label: 'Learn' },
  { key: 'visualize', label: 'Visualize' },
]

function TabBar({ active, onChange }: TabBarProps) {
  return (
    <div className="tab-bar">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          className={`tab-button ${active === tab.key ? 'is-active' : ''}`}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export default TabBar
