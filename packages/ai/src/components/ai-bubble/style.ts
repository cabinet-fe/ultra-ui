import '@veltra/desktop/components/button/style'
import '@veltra/desktop/components/message/style'
// 引入第三方 CSS 子路径的 ambient 声明（dist/css-shims.d.ts），否则本文件声明产物里的
// `import 'markstream-vue/index.css'` 在宿主 noUncheckedSideEffectImports 下报 TS2882。
// 该模块为空，打包时被 elide，不产生运行时 import。
import '../../css-shims.js'
import 'markstream-vue/index.css'
import '../ai-attachments/style'
import './style.scss'
