
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  ShieldCheck,
  History,
  Settings,
  HeartHandshake,
  X,
  Users
} from 'lucide-react'
import { motion } from 'framer-motion'

const links = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
    roles: ['volunteer', 'reviewer', 'admin'],
    end: true
  },
  {
    to: '/contributions',
    label: 'My contributions',
    icon: ClipboardList,
    roles: ['volunteer']
  },
  {
    to: '/reviews',
    label: 'Review queue',
    icon: ShieldCheck,
    roles: ['reviewer', 'admin']
  },
  {
    to: '/audit',
    label: 'Review history',
    icon: History,
    roles: ['reviewer', 'admin']
  },
  {
    to: '/reviewer-management',
    label: 'Reviewer Management',
    icon: Users,
    roles: ['admin']
  },
  {
    to: '/settings',
    label: 'Settings',
    icon: Settings,
    roles: ['volunteer', 'reviewer', 'admin']
  }
]

export default function Sidebar({ open, onClose, role }) {
  return (
    <>
      {open && (
        <button
          className="mobile-scrim"
          aria-label="Close menu"
          onClick={onClose}
        />
      )}

      <motion.aside
        className={`sidebar ${open ? 'sidebar-open' : ''}`}
        initial={false}
      >
        <div className="brand">
          <div className="brand-mark">
            <HeartHandshake size={21} strokeWidth={2.3} />
          </div>

          <div>
            <strong>VolunteerProof</strong>
            <span>CONTRIBUTION RECORDS</span>
          </div>

          <button
            className="icon-button sidebar-close"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="nav-list">
          {links
            .filter(item => item.roles.includes(role))
            .map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onClose}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={19} strokeWidth={1.9} />
                <span>{label}</span>
              </NavLink>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <ShieldCheck size={18} />
            </div>

            <strong>Your work, verified.</strong>

            <p>
              Every approved contribution creates a trusted
              record you control.
            </p>
          </div>

          <div className="sidebar-foot">
            <span className="online-dot" />
            Secure workspace
            <span className="version">v1.0</span>
          </div>
        </div>
      </motion.aside>
    </>
  )
}
