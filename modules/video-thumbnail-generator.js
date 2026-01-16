/**
 * 视频缩略图生成器
 * 用于从视频文件中自动生成多个缩略图，供用户选择作为视频封面
 */
class VideoThumbnailGenerator {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.thumbnails = [];
        this.currentVideo = null;
    }

    /**
     * 从视频文件生成缩略图
     * @param {File} videoFile - 视频文件
     * @param {Object} options - 配置选项
     * @returns {Promise<Array>} 缩略图数组
     */
    async generateThumbnails(videoFile, options = {}) {
        const {
            count = 8,           // 生成缩略图数量
            width = 320,         // 缩略图宽度
            height = 180,        // 缩略图高度
            quality = 0.8,       // 图片质量
            skipStart = 5,       // 跳过开始的秒数
            skipEnd = 5          // 跳过结束的秒数
        } = options;

        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            
            video.onloadedmetadata = async () => {
                try {
                    const duration = video.duration;
                    const effectiveDuration = duration - skipStart - skipEnd;
                    
                    if (effectiveDuration <= 0) {
                        reject(new Error('视频时长太短，无法生成缩略图'));
                        return;
                    }
                    
                    // 计算采样时间点
                    const timePoints = [];
                    const interval = effectiveDuration / count;
                    
                    for (let i = 0; i < count; i++) {
                        const time = skipStart + (interval * i) + (interval / 2);
                        timePoints.push(Math.min(time, duration - 1));
                    }
                    
                    // 生成缩略图
                    const thumbnails = [];
                    for (const time of timePoints) {
                        const thumbnail = await this.captureFrame(video, time, width, height, quality);
                        thumbnails.push({
                            url: thumbnail,
                            time: time,
                            timeString: this.formatTime(time)
                        });
                    }
                    
                    this.thumbnails = thumbnails;
                    this.currentVideo = videoFile;
                    resolve(thumbnails);
                    
                } catch (error) {
                    reject(error);
                } finally {
                    window.URL.revokeObjectURL(video.src);
                }
            };
            
            video.onerror = () => {
                reject(new Error('无法加载视频文件'));
            };
            
            video.src = URL.createObjectURL(videoFile);
        });
    }

    /**
     * 捕获视频指定时间点的帧
     * @param {HTMLVideoElement} video - 视频元素
     * @param {number} time - 时间点（秒）
     * @param {number} width - 输出宽度
     * @param {number} height - 输出高度
     * @param {number} quality - 图片质量
     * @returns {Promise<string>} 图片数据URL
     */
    captureFrame(video, time, width, height, quality) {
        return new Promise((resolve, reject) => {
            const seekHandler = () => {
                try {
                    // 设置画布尺寸
                    this.canvas.width = width;
                    this.canvas.height = height;
                    
                    // 计算视频缩放比例以适应画布
                    const videoRatio = video.videoWidth / video.videoHeight;
                    const canvasRatio = width / height;
                    
                    let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
                    
                    if (videoRatio > canvasRatio) {
                        // 视频更宽，以高度为准
                        drawHeight = height;
                        drawWidth = height * videoRatio;
                        offsetX = (width - drawWidth) / 2;
                    } else {
                        // 视频更高，以宽度为准
                        drawWidth = width;
                        drawHeight = width / videoRatio;
                        offsetY = (height - drawHeight) / 2;
                    }
                    
                    // 清空画布
                    this.ctx.clearRect(0, 0, width, height);
                    
                    // 绘制视频帧
                    this.ctx.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
                    
                    // 转换为图片
                    const dataUrl = this.canvas.toDataURL('image/jpeg', quality);
                    resolve(dataUrl);
                    
                } catch (error) {
                    reject(error);
                } finally {
                    video.removeEventListener('seeked', seekHandler);
                }
            };
            
            video.addEventListener('seeked', seekHandler);
            video.currentTime = time;
        });
    }

    /**
     * 格式化时间显示
     * @param {number} seconds - 秒数
     * @returns {string} 格式化的时间字符串
     */
    formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * 显示缩略图选择界面
     * @param {Array} thumbnails - 缩略图数组
     * @param {Function} onSelect - 选择回调函数
     * @param {string} selectedUrl - 已选择的缩略图URL
     */
    showThumbnailSelector(thumbnails, onSelect, selectedUrl = null) {
        // 移除已存在的选择器
        const existingSelector = document.getElementById('thumbnailSelector');
        if (existingSelector) {
            existingSelector.remove();
        }

        // 创建选择器HTML
        const selectorHtml = `
            <div id="thumbnailSelector" class="thumbnail-selector">
                <div class="thumbnail-selector-content">
                    <div class="thumbnail-selector-header">
                        <h3>选择视频封面</h3>
                        <button class="close-btn" onclick="this.closest('.thumbnail-selector').remove()">&times;</button>
                    </div>
                    <div class="thumbnail-grid">
                        ${thumbnails.map((thumb, index) => `
                            <div class="thumbnail-item ${thumb.url === selectedUrl ? 'selected' : ''}" 
                                 data-url="${thumb.url}" 
                                 data-time="${thumb.time}"
                                 onclick="this.classList.toggle('selected')">
                                <img src="${thumb.url}" alt="缩略图 ${index + 1}">
                                <div class="thumbnail-time">${thumb.timeString}</div>
                                <div class="thumbnail-overlay">
                                    <i class="fas fa-check"></i>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="thumbnail-selector-actions">
                        <button class="btn btn-secondary" onclick="this.closest('.thumbnail-selector').remove()">取消</button>
                        <button class="btn btn-primary" onclick="confirmThumbnailSelection()">确认选择</button>
                    </div>
                </div>
            </div>
        `;

        // 添加到页面
        document.body.insertAdjacentHTML('beforeend', selectorHtml);

        // 保存回调函数
        window.currentThumbnailSelectCallback = onSelect;
    }

    /**
     * 获取选中的缩略图
     * @returns {Object|null} 选中的缩略图信息
     */
    getSelectedThumbnail() {
        const selectedItem = document.querySelector('.thumbnail-item.selected');
        if (!selectedItem) return null;

        const url = selectedItem.dataset.url;
        const time = parseFloat(selectedItem.dataset.time);
        
        // 从缩略图数组中查找完整信息
        const thumbnail = this.thumbnails.find(thumb => thumb.url === url);
        return thumbnail || { url, time };
    }

    /**
     * 自动选择最佳缩略图
     * @param {Array} thumbnails - 缩略图数组
     * @returns {Object} 选中的缩略图
     */
    selectBestThumbnail(thumbnails) {
        if (thumbnails.length === 0) return null;

        // 简单策略：选择中间位置的缩略图
        const middleIndex = Math.floor(thumbnails.length / 2);
        return thumbnails[middleIndex];
    }

    /**
     * 将缩略图转换为文件对象
     * @param {string} dataUrl - 图片数据URL
     * @param {string} filename - 文件名
     * @returns {File} 文件对象
     */
    dataUrlToFile(dataUrl, filename = 'thumbnail.jpg') {
        const arr = dataUrl.split(',');
        const mime = arr[0].match(/:(.*?);/)[1];
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        
        return new File([u8arr], filename, { type: mime });
    }
}

// 全局实例
window.videoThumbnailGenerator = new VideoThumbnailGenerator();

// 确认缩略图选择的函数
function confirmThumbnailSelection() {
    const selectedThumbnail = window.videoThumbnailGenerator.getSelectedThumbnail();
    
    if (!selectedThumbnail) {
        showNotification('请选择一个缩略图', 'warning');
        return;
    }

    // 调用回调函数
    if (window.currentThumbnailSelectCallback) {
        window.currentThumbnailSelectCallback(selectedThumbnail);
    }

    // 关闭选择器
    const selector = document.getElementById('thumbnailSelector');
    if (selector) {
        selector.remove();
    }
}

// 显示通知的函数（如果不存在）
if (typeof showNotification !== 'function') {
    window.showNotification = function(message, type = 'info') {
        console.log(`[${type.toUpperCase()}] ${message}`);
    };
}