import { motion } from 'framer-motion'

export default function StatCard({ label, value, note, icon: Icon, tone = 'mint', delay = 0 }) {
  return <motion.div className="stat-card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay,duration:.35}}>
    <div className={`stat-icon ${tone}`}><Icon size={20} strokeWidth={2}/></div>
    <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
  </motion.div>
}
