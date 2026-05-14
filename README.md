# 🏠 MyHomepage - 极简新标签页

[![GitHub stars](https://img.shields.io/github/stars/yourusername/my-homepage?style=flat-square)](https://github.com/yourusername/my-homepage/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/yourusername/my-homepage?style=flat-square)](https://github.com/yourusername/my-homepage/network)
[![License](https://img.shields.io/github/license/yourusername/my-homepage?style=flat-square)](LICENSE)

一个功能强大、极简、高度可定制的 Chrome 新标签页扩展，让你的起始页面变得干净、高效、美观。

![Preview](screenshots/preview.png)

## ✨ 功能特性

### 🎨 个性化定制
- **4K 高清壁纸** - 支持 1080P/2K/4K 分辨率，6 种分类（自然、建筑、科技、抽象、太空、艺术）
- **壁纸收藏** - 右键收藏喜欢的壁纸，不会被刷新覆盖
- **液态玻璃风格** - iOS 26 风格的毛玻璃 UI 设计
- **自定义颜色** - 时间、日期、收藏夹文字颜色可自定义（8 种颜色）

### 🔍 智能搜索
- **多搜索引擎** - Google、Bing、DuckDuckGo、百度一键切换
- **大圆角搜索框** - 精致的胶囊式设计

### 🗂️ 标签页管理
- **瀑布流布局** - 两列瀑布流，卡片高度自适应
- **分组显示** - 按域名自动分组
- **重复检测** - 自动检测重复标签，一键关闭
- **快速搜索** - `Shift+L` 快速聚焦搜索框，支持上下键导航
- **跨窗口管理** - 管理所有窗口的标签页

### 📌 收藏夹
- **16 个快捷方式** - 8×2 网格布局
- **自动获取图标** - 自动获取网站 favicon
- **键盘快捷键** - 数字键 1-9 快速打开，字母键 A-Z 自定义快捷键

### 🌤️ 天气 widget
- **实时天气** - 自动定位或手动设置城市
- **明日预报** - 显示明日温度范围
- **空气质量** - AQI 指数和等级

### ⌨️ 快捷键
| 快捷键 | 功能 |
|--------|------|
| `1-9` | 快速打开收藏夹前 9 个 |
| `A-Z` | 打开对应快捷键的网站 |
| `Alt` | 显示快捷键提示 |
| `Shift+L` | 聚焦标签搜索框 |
| `↑ ↓` | 搜索时切换高亮标签 |
| `Enter` | 跳转到高亮标签 |
| `Esc` | 退出搜索 |

## 📦 安装方法

### 方式一：Chrome 应用商店（推荐）
[点击安装](https://chrome.google.com/webstore/detail/xxxxxxxx)（审核中）

### 方式二：开发者模式安装

1. **下载扩展**
   ```bash
   git clone https://github.com/yourusername/my-homepage.git
   ```

2. **打开 Chrome 扩展页面**
   - 地址栏输入 `chrome://extensions/`
   - 开启右上角「开发者模式」

3. **加载扩展**
   - 点击「加载已解压的扩展程序」
   - 选择下载的 `chrome-homepage-extension` 文件夹

4. **完成！** 打开新标签页即可使用

## 🛠️ 技术栈

- **Manifest V3** - Chrome 扩展最新标准
- **纯原生 JS** - 无框架依赖，轻量快速
- **CSS Grid/Flexbox** - 现代化布局
- **Chrome Storage API** - 数据同步存储
- **Open-Meteo API** - 天气数据

## 📁 项目结构

```
chrome-homepage-extension/
├── manifest.json          # 扩展配置
├── newtab.html           # 新标签页主页面
├── popup.html            # 扩展图标弹出页
├── popup.js              # 弹出页脚本
├── css/
│   └── style.css         # 样式文件
├── js/
│   ├── newtab.js         # 主逻辑脚本
│   └── lunar.js          # 农历计算
├── icons/                # 扩展图标
└── README.md             # 说明文档
```

## 🎯 使用技巧

### 添加当前页面到收藏夹
1. 点击扩展图标（地址栏右侧）
2. 点击「添加当前页面到收藏夹」
3. 编辑名称、设置快捷键（可选）
4. 点击确认

### 收藏壁纸
在设置面板的壁纸库中，右键点击图片即可收藏

### 快速切换搜索引擎
点击搜索框左侧的图标，在下拉菜单中选择

### 关闭重复标签
当检测到重复标签时，顶部会显示橙色提示条，点击「关闭重复」一键清理

## 📝 更新日志

### v5.5 (2026-04-25)
- ✨ 新增 Shift+L 快捷键聚焦搜索框
- ✨ 新增收藏夹文字颜色自定义
- ✨ 新增扩展图标点击添加收藏功能
- ✨ 新增标签搜索上下键导航
- 🎨 更新扩展图标
- 🔧 优化瀑布流布局

### v5.0 (2026-04-25)
- ✨ 全新 iOS 26 液态玻璃风格设计
- ✨ 新增两列瀑布流标签管理
- ✨ 新增重复标签检测和高亮
- ✨ 新增壁纸分类和分辨率选择
- ✨ 新增天气明日预报和空气质量

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

[MIT License](LICENSE) © 2026 MyHomepage

---

**Made with ❤️ by [yourname]**
