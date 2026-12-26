
import { Bell, Menu, Search } from 'lucide-react'

export default function Topbar({ user, role, onMenu }) {
  const name =
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'User'

  const roleLabel = {
    volunteer: 'Volunteer',
    reviewer: 'Reviewer',
    admin: 'Administrator'
  }

  return (
    <header className="topbar">
      <button
        className="icon-button mobile-menu"
        aria-label="Open menu"
        onClick={onMenu}
      >
        <Menu size={21} />
      </button>

      <div className="top-search">
        <Search size={17} />
        <span>Search contributions, organizations...</span>
        <kbd>⌘ K</kbd>
      </div>

      <div className="top-actions">
        <button
          className="icon-button notification-button"
          aria-label="Notifications"
        >
          <Bell size={19} />
          <i />
        </button>

        <div className="top-divider" />

        <div className="user-chip">
          <div className="avatar">
            {name
              .split(' ')
              .map(x => x[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>

          <div className="user-info">
            <strong>{name}</strong>
            <span>
              {roleLabel[role] || 'Volunteer'}
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
