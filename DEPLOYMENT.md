# 静态网站部署指南

本指南将帮助您将导出的静态网站部署到各种云端平台。

## 📁 静态网站文件

所有静态文件位于 `dist` 目录中：
- `index.html` - 主页面
- `styles.css` - 样式文件
- `script.js` - JavaScript 逻辑
- `data.js` - 静态数据文件
- `modules/` - 功能模块目录
- `README.md` - 说明文档

## 🚀 部署方法

### 方法 1: GitHub Pages（推荐）

**优点：** 免费、稳定、支持自定义域名

**步骤：**

1. **创建 GitHub 仓库**
   ```
   登录 GitHub → 创建新仓库 → 命名为 your-username.github.io
   ```

2. **上传文件**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/your-username/your-repo.git
   git push -u origin main
   ```

3. **启用 GitHub Pages**
   - 进入仓库设置 (Settings)
   - 找到 "Pages" 选项
   - 在 "Source" 中选择 "Deploy from a branch"
   - 选择 "main" 分支和 "/ (root)" 目录
   - 点击 "Save"

4. **访问网站**
   ```
   https://your-username.github.io
   ```

### 方法 2: Vercel（推荐）

**优点：** 免费额度大、部署速度快、自动 HTTPS

**步骤：**

1. **安装 Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **部署网站**
   ```bash
   cd dist
   vercel
   ```

3. **按照提示操作**
   - 登录 Vercel 账号
   - 设置项目名称
   - 选择部署设置（使用默认即可）

4. **访问网站**
   ```
   https://your-project.vercel.app
   ```

### 方法 3: Netlify（推荐）

**优点：** 免费、拖拽部署、支持表单

**步骤：**

1. **访问 Netlify**
   ```
   https://app.netlify.com/drop
   ```

2. **拖拽部署**
   - 将 `dist` 文件夹拖拽到上传区域
   - 等待上传完成

3. **访问网站**
   ```
   https://random-name.netlify.app
   ```

4. **自定义域名（可选）**
   - 在 Site settings → Domain management 中添加自定义域名

### 方法 4: 腾讯云 COS（适合国内访问）

**优点：** 国内访问速度快、已配置好

**步骤：**

1. **上传到 COS**
   - 登录腾讯云控制台
   - 进入对象存储 COS
   - 选择您的存储桶
   - 上传 `dist` 目录中的所有文件

2. **配置静态网站**
   - 在存储桶设置中启用"静态网站"
   - 设置索引文档为 `index.html`
   - 启用 HTTPS

3. **访问网站**
   ```
   https://your-bucket-name.cos.ap-shanghai.myqcloud.com
   ```

### 方法 5: 阿里云 OSS

**步骤：**

1. **创建存储桶**
   - 登录阿里云控制台
   - 创建对象存储 OSS 存储桶
   - 设置为公共读

2. **上传文件**
   - 上传 `dist` 目录中的所有文件
   - 确保文件路径正确

3. **配置静态网站**
   - 在存储桶设置中启用"静态网站"
   - 设置默认首页为 `index.html`

4. **访问网站**
   ```
   https://your-bucket-name.oss-cn-hangzhou.aliyuncs.com
   ```

## 📝 本地预览

在部署之前，您可以在本地预览静态网站：

### 使用 Python（推荐）

1. **启动预览服务器**
   ```bash
   cd dist
   python -m http.server 8080
   ```

2. **访问网站**
   ```
   http://localhost:8080
   ```

### 使用 Node.js

1. **安装 http-server**
   ```bash
   npm install -g http-server
   ```

2. **启动预览服务器**
   ```bash
   cd dist
   http-server -p 8080
   ```

3. **访问网站**
   ```
   http://localhost:8080
   ```

### 使用提供的启动脚本

双击运行 `start-static.bat` 文件即可启动预览服务器。

## 🔧 更新网站内容

当您需要更新网站内容时：

1. **修改数据文件**
   ```
   编辑 config/website-content.json
   ```

2. **重新导出**
   ```bash
   node export-static.js
   ```

3. **重新部署**
   - 将新的 `dist` 目录内容上传到您的托管服务
   - 或使用 Git 提交并推送（GitHub Pages）

## 📊 性能优化建议

1. **图片优化**
   - 使用 WebP 格式
   - 压缩图片大小
   - 使用 CDN 加速

2. **启用压缩**
   - 启用 Gzip 压缩
   - 使用 Brotli 压缩

3. **缓存策略**
   - 设置合适的缓存头
   - 使用版本号管理静态资源

4. **HTTPS**
   - 启用 HTTPS
   - 配置 SSL 证书

## 🐛 常见问题

### Q: 视频无法播放？
A: 确保 `data.js` 中的视频 URL 是可访问的 HTTPS 链接。

### Q: 图片显示不出来？
A: 检查图片 URL 是否正确，确保 CORS 配置允许跨域访问。

### Q: 网站加载缓慢？
A: 使用 CDN 加速静态资源，优化图片大小。

### Q: 如何自定义域名？
A: 在托管平台的设置中添加自定义域名，并配置 DNS 解析。

## 📞 技术支持

如遇到问题，请检查：
1. 浏览器控制台是否有错误
2. 网络连接是否正常
3. 文件路径是否正确
4. 托平台服务是否正常运行

---

**最后更新：** 2026年1月14日
**版本：** 1.0.0