declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<object, object, any>
  export default component
}

declare module '*.scss' {}

declare module '*.css' {}

declare module '*?url' {
  const url: string
  export default url
}
