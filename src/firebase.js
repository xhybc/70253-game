import { initializeApp } from 'firebase/app'
import { getDatabase, ref, set, onValue, push } from 'firebase/database'

const firebaseConfig = {
  // 这里需要替换为您的Firebase配置
  // 您可以在Firebase控制台获取这些配置
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
}

const app = initializeApp(firebaseConfig)
const database = getDatabase(app)

export { database, ref, set, onValue, push }
