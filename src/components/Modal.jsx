import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function Modal({ open, onClose, title, children, wide = false }) {
  return <AnimatePresence>{open && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <motion.section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} initial={{opacity:0,y:16,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}} transition={{duration:.2}}>
      <div className="modal-head"><div><span className="eyebrow">VOLUNTEERPROOF</span><h2>{title}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20}/></button></div>
      {children}
    </motion.section>
  </div>}</AnimatePresence>
}
