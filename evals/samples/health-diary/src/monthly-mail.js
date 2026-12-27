import { sendMail } from './outside.js'
import { openStore } from './store.js'

for (const { email } of openStore('diary.db').peopleWhoWantMail()) {
  try {
    await sendMail(email, 'Your month', 'Look back at your month in the diary. You can stop this mail in the settings.')
  } catch (error) {
    console.error('a mail failed:', error.message)
    process.exitCode = 1
  }
}
