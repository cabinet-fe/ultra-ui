import * as presets from './presets'

/** 唯一的预设展示清单。按系列排列，名称与停靠顺序供主题编辑器、演示站和文档共用。 */
const descriptions: Record<keyof typeof presets, [label: string, tag: string]> = {
  lightTheme: ['默认浅色', '默认浅灰'],
  warmPaperTheme: ['午后暖纸', '暖棉纸/焦柿红'],
  milkySoftTheme: ['柔雾奶油', '柔雾奶油/覆盆子红'],
  dopaminePopTheme: ['热烈多巴胺', '撞色墨线/硬偏移'],
  inkWashTheme: ['新中式水墨', '宣纸水墨/朱砂'],
  frostedAcrylicTheme: ['磨砂亚克力', '磨砂亚克力/冷雾蓝'],
  editorialBroadsheetTheme: ['大报社论', '新闻纸/高对比衬线'],
  darkTheme: ['默认深色', '默认曜石'],
  cinemaScopeTheme: ['宽幕夜映', '影院宽幕/钨丝橙'],
  techToyTheme: ['潮流机玩', '暗黑机能/酸性绿'],
  futureSciFiTheme: ['未来科幻', '科幻全息/蓝绿'],
  midnightVinylTheme: ['深夜爵士', '黑胶胡桃/钨丝琥珀'],
  noirAtelierTheme: ['暗室极简', '近黑极简/银灰']
}

export const themePresets = (Object.keys(descriptions) as (keyof typeof presets)[]).map(
  (exportName) => {
    const [label, tag] = descriptions[exportName]
    const value = exportName
      .replace(/Theme$/, '')
      .replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    const theme = presets[exportName]
    return { value, label, tag, exportName, theme }
  }
)
