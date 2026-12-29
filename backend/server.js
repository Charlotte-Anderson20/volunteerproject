import express from 'express'
import inviteReviewer from './invite-reviewer.js'

const app = express()

app.use(express.json())
app.use('/api', inviteReviewer)

app.listen(3000, () => {
  console.log('Backend running on port 3000')
})