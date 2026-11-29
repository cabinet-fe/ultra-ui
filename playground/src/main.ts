import { createApp, h } from 'vue'

import App from './App.vue'
import { router } from './router'

import '@veltra/styles/normalize'

import './demo.scss'

const app = createApp({ render: () => h(App) })

app.use(router)

app.mount('#app')
