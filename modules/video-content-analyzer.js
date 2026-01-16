/**
 * 视频内容识别器
 * 用于分析视频内容，识别关键场景、人物、物体等
 */
class VideoContentAnalyzer {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.analysisResults = null;
    }

    /**
     * 分析视频内容
     * @param {File} videoFile - 视频文件
     * @param {Object} options - 分析选项
     * @returns {Promise<Object>} 分析结果
     */
    async analyzeVideoContent(videoFile, options = {}) {
        const {
            sampleCount = 10,      // 采样帧数
            minSceneChange = 0.3,  // 最小场景变化阈值
            analyzeColors = true,  // 是否分析颜色
            analyzeBrightness = true, // 是否分析亮度
            detectMotion = true    // 是否检测运动
        } = options;

        return new Promise((resolve, reject) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            
            video.onloadedmetadata = async () => {
                try {
                    const duration = video.duration;
                    const frameData = [];
                    
                    // 计算采样时间点
                    const timePoints = this.calculateSamplePoints(duration, sampleCount);
                    
                    // 采集每一帧的数据
                    for (const time of timePoints) {
                        const frameInfo = await this.captureFrameData(video, time);
                        frameData.push(frameInfo);
                    }
                    
                    // 分析场景变化
                    const sceneChanges = this.detectSceneChanges(frameData, minSceneChange);
                    
                    // 分析颜色特征
                    const colorAnalysis = analyzeColors ? this.analyzeColors(frameData) : null;
                    
                    // 分析亮度变化
                    const brightnessAnalysis = analyzeBrightness ? this.analyzeBrightness(frameData) : null;
                    
                    // 检测运动区域
                    const motionAnalysis = detectMotion ? this.detectMotionAreas(frameData) : null;
                    
                    // 生成内容摘要
                    const contentSummary = this.generateContentSummary(
                        frameData, 
                        sceneChanges, 
                        colorAnalysis, 
                        brightnessAnalysis, 
                        motionAnalysis
                    );
                    
                    // 生成推荐标签
                    const suggestedTags = this.generateSuggestedTags(contentSummary);
                    
                    // 生成关键帧推荐
                    const keyFrames = this.recommendKeyFrames(frameData, sceneChanges);
                    
                    this.analysisResults = {
                        duration,
                        frameData,
                        sceneChanges,
                        colorAnalysis,
                        brightnessAnalysis,
                        motionAnalysis,
                        contentSummary,
                        suggestedTags,
                        keyFrames,
                        analyzedAt: new Date().toISOString()
                    };
                    
                    resolve(this.analysisResults);
                    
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
     * 计算采样时间点
     * @param {number} duration - 视频时长
     * @param {number} count - 采样数量
     * @returns {Array} 时间点数组
     */
    calculateSamplePoints(duration, count) {
        const points = [];
        const interval = duration / (count + 1);
        
        for (let i = 1; i <= count; i++) {
            points.push(interval * i);
        }
        
        return points;
    }

    /**
     * 捕获帧数据
     * @param {HTMLVideoElement} video - 视频元素
     * @param {number} time - 时间点
     * @returns {Promise<Object>} 帧数据
     */
    async captureFrameData(video, time) {
        return new Promise((resolve, reject) => {
            const seekHandler = () => {
                try {
                    // 设置画布尺寸
                    this.canvas.width = 320; // 降低分辨率以提高性能
                    this.canvas.height = 180;
                    
                    // 绘制视频帧
                    this.ctx.drawImage(video, 0, 0, this.canvas.width, this.canvas.height);
                    
                    // 获取图像数据
                    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
                    
                    // 分析帧特征
                    const frameInfo = {
                        time,
                        histogram: this.calculateHistogram(imageData),
                        brightness: this.calculateBrightness(imageData),
                        contrast: this.calculateContrast(imageData),
                        dominantColors: this.getDominantColors(imageData, 3),
                        edgeDensity: this.calculateEdgeDensity(imageData)
                    };
                    
                    resolve(frameInfo);
                    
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
     * 计算颜色直方图
     * @param {ImageData} imageData - 图像数据
     * @returns {Object} RGB直方图
     */
    calculateHistogram(imageData) {
        const histogram = { r: new Array(256).fill(0), g: new Array(256).fill(0), b: new Array(256).fill(0) };
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            histogram.r[data[i]]++;
            histogram.g[data[i + 1]]++;
            histogram.b[data[i + 2]]++;
        }
        
        return histogram;
    }

    /**
     * 计算亮度
     * @param {ImageData} imageData - 图像数据
     * @returns {number} 平均亮度值
     */
    calculateBrightness(imageData) {
        const data = imageData.data;
        let totalBrightness = 0;
        
        for (let i = 0; i < data.length; i += 4) {
            // 使用标准亮度公式
            const brightness = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            totalBrightness += brightness;
        }
        
        return totalBrightness / (data.length / 4);
    }

    /**
     * 计算对比度
     * @param {ImageData} imageData - 图像数据
     * @returns {number} 对比度值
     */
    calculateContrast(imageData) {
        const data = imageData.data;
        let sum = 0;
        let sumSquared = 0;
        const pixelCount = data.length / 4;
        
        for (let i = 0; i < data.length; i += 4) {
            const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            sum += gray;
            sumSquared += gray * gray;
        }
        
        const mean = sum / pixelCount;
        const variance = (sumSquared / pixelCount) - (mean * mean);
        return Math.sqrt(variance);
    }

    /**
     * 获取主要颜色
     * @param {ImageData} imageData - 图像数据
     * @param {number} count - 颜色数量
     * @returns {Array} 主要颜色数组
     */
    getDominantColors(imageData, count = 3) {
        const data = imageData.data;
        const colorMap = {};
        
        // 简化颜色空间（将RGB值量化）
        for (let i = 0; i < data.length; i += 4) {
            const r = Math.floor(data[i] / 32) * 32;
            const g = Math.floor(data[i + 1] / 32) * 32;
            const b = Math.floor(data[i + 2] / 32) * 32;
            
            const key = `${r},${g},${b}`;
            colorMap[key] = (colorMap[key] || 0) + 1;
        }
        
        // 按频率排序并返回前N个颜色
        const sortedColors = Object.entries(colorMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, count)
            .map(([color]) => {
                const [r, g, b] = color.split(',').map(Number);
                return { r, g, b, hex: this.rgbToHex(r, g, b) };
            });
        
        return sortedColors;
    }

    /**
     * RGB转十六进制
     * @param {number} r - 红色值
     * @param {number} g - 绿色值
     * @param {number} b - 蓝色值
     * @returns {string} 十六进制颜色值
     */
    rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
    }

    /**
     * 计算边缘密度
     * @param {ImageData} imageData - 图像数据
     * @returns {number} 边缘密度
     */
    calculateEdgeDensity(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        let edgeCount = 0;
        
        // 简单的边缘检测算法
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = (y * width + x) * 4;
                
                // 计算梯度
                const gx = 
                    -1 * data[((y - 1) * width + (x - 1)) * 4] +
                    1 * data[((y - 1) * width + (x + 1)) * 4] +
                    -2 * data[(y * width + (x - 1)) * 4] +
                    2 * data[(y * width + (x + 1)) * 4] +
                    -1 * data[((y + 1) * width + (x - 1)) * 4] +
                    1 * data[((y + 1) * width + (x + 1)) * 4];
                
                const gy = 
                    -1 * data[((y - 1) * width + (x - 1)) * 4] +
                    -2 * data[((y - 1) * width + x) * 4] +
                    -1 * data[((y - 1) * width + (x + 1)) * 4] +
                    1 * data[((y + 1) * width + (x - 1)) * 4] +
                    2 * data[((y + 1) * width + x) * 4] +
                    1 * data[((y + 1) * width + (x + 1)) * 4];
                
                const magnitude = Math.sqrt(gx * gx + gy * gy);
                if (magnitude > 30) edgeCount++;
            }
        }
        
        return edgeCount / ((width - 2) * (height - 2));
    }

    /**
     * 检测场景变化
     * @param {Array} frameData - 帧数据数组
     * @param {number} threshold - 变化阈值
     * @returns {Array} 场景变化点
     */
    detectSceneChanges(frameData, threshold = 0.3) {
        const sceneChanges = [];
        
        for (let i = 1; i < frameData.length; i++) {
            const current = frameData[i];
            const previous = frameData[i - 1];
            
            // 计算帧间差异
            const histogramDiff = this.calculateHistogramDifference(current.histogram, previous.histogram);
            const brightnessDiff = Math.abs(current.brightness - previous.brightness);
            const contrastDiff = Math.abs(current.contrast - previous.contrast);
            
            // 综合变化分数
            const changeScore = (histogramDiff * 0.5) + (brightnessDiff * 0.3) + (contrastDiff * 0.2);
            
            if (changeScore > threshold) {
                sceneChanges.push({
                    time: current.time,
                    score: changeScore,
                    type: this.classifySceneChange(current, previous)
                });
            }
        }
        
        return sceneChanges;
    }

    /**
     * 计算直方图差异
     * @param {Object} hist1 - 直方图1
     * @param {Object} hist2 - 直方图2
     * @returns {number} 差异值
     */
    calculateHistogramDifference(hist1, hist2) {
        let diff = 0;
        
        for (let channel of ['r', 'g', 'b']) {
            for (let i = 0; i < 256; i++) {
                diff += Math.abs(hist1[channel][i] - hist2[channel][i]);
            }
        }
        
        // 归一化
        const maxValue = 256 * 256 * 3;
        return diff / maxValue;
    }

    /**
     * 分类场景变化类型
     * @param {Object} current - 当前帧
     * @param {Object} previous - 前一帧
     * @returns {string} 变化类型
     */
    classifySceneChange(current, previous) {
        const brightnessChange = Math.abs(current.brightness - previous.brightness);
        const edgeChange = Math.abs(current.edgeDensity - previous.edgeDensity);
        
        if (brightnessChange > 50) {
            return 'lighting_change';
        } else if (edgeChange > 0.1) {
            return 'motion_change';
        } else {
            return 'content_change';
        }
    }

    /**
     * 分析颜色特征
     * @param {Array} frameData - 帧数据数组
     * @returns {Object} 颜色分析结果
     */
    analyzeColors(frameData) {
        const allColors = [];
        let totalBrightness = 0;
        
        frameData.forEach(frame => {
            allColors.push(...frame.dominantColors);
            totalBrightness += frame.brightness;
        });
        
        // 统计最常见的主要颜色
        const colorFrequency = {};
        allColors.forEach(color => {
            const key = color.hex;
            colorFrequency[key] = (colorFrequency[key] || 0) + 1;
        });
        
        const dominantColors = Object.entries(colorFrequency)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([hex]) => hex);
        
        // 判断整体色调
        const avgBrightness = totalBrightness / frameData.length;
        let colorTone = 'neutral';
        
        if (avgBrightness > 180) {
            colorTone = 'bright';
        } else if (avgBrightness < 80) {
            colorTone = 'dark';
        } else if (dominantColors.some(hex => hex.includes('ff'))) {
            colorTone = 'warm';
        } else if (dominantColors.some(hex => hex.includes('00') || hex.includes('33'))) {
            colorTone = 'cool';
        }
        
        return {
            dominantColors,
            colorTone,
            avgBrightness
        };
    }

    /**
     * 分析亮度变化
     * @param {Array} frameData - 帧数据数组
     * @returns {Object} 亮度分析结果
     */
    analyzeBrightness(frameData) {
        const brightnessValues = frameData.map(frame => frame.brightness);
        const avgBrightness = brightnessValues.reduce((a, b) => a + b, 0) / brightnessValues.length;
        
        const maxBrightness = Math.max(...brightnessValues);
        const minBrightness = Math.min(...brightnessValues);
        const brightnessRange = maxBrightness - minBrightness;
        
        // 检测亮度变化模式
        let lightingPattern = 'stable';
        if (brightnessRange > 100) {
            lightingPattern = 'dynamic';
        } else if (brightnessRange > 50) {
            lightingPattern = 'variable';
        }
        
        return {
            avgBrightness,
            maxBrightness,
            minBrightness,
            brightnessRange,
            lightingPattern
        };
    }

    /**
     * 检测运动区域
     * @param {Array} frameData - 帧数据数组
     * @returns {Object} 运动分析结果
     */
    detectMotionAreas(frameData) {
        const motionLevels = [];
        
        for (let i = 1; i < frameData.length; i++) {
            const current = frameData[i];
            const previous = frameData[i - 1];
            
            // 使用边缘密度变化作为运动指标
            const motionLevel = Math.abs(current.edgeDensity - previous.edgeDensity);
            motionLevels.push({
                time: current.time,
                level: motionLevel
            });
        }
        
        // 计算平均运动水平
        const avgMotionLevel = motionLevels.reduce((sum, m) => sum + m.level, 0) / motionLevels.length;
        
        // 分类运动强度
        let motionIntensity = 'low';
        if (avgMotionLevel > 0.15) {
            motionIntensity = 'high';
        } else if (avgMotionLevel > 0.08) {
            motionIntensity = 'medium';
        }
        
        return {
            motionLevels,
            avgMotionLevel,
            motionIntensity
        };
    }

    /**
     * 生成内容摘要
     * @param {Array} frameData - 帧数据
     * @param {Array} sceneChanges - 场景变化
     * @param {Object} colorAnalysis - 颜色分析
     * @param {Object} brightnessAnalysis - 亮度分析
     * @param {Object} motionAnalysis - 运动分析
     * @returns {Object} 内容摘要
     */
    generateContentSummary(frameData, sceneChanges, colorAnalysis, brightnessAnalysis, motionAnalysis) {
        const summary = {
            sceneCount: sceneChanges.length + 1,
            visualStyle: this.determineVisualStyle(colorAnalysis, brightnessAnalysis),
            contentComplexity: this.assessContentComplexity(frameData, sceneChanges, motionAnalysis),
            recommendedCategory: this.recommendCategory(colorAnalysis, motionAnalysis),
            visualKeywords: []
        };
        
        // 生成视觉关键词
        if (colorAnalysis.colorTone === 'bright') {
            summary.visualKeywords.push('明亮', '清晰');
        } else if (colorAnalysis.colorTone === 'dark') {
            summary.visualKeywords.push('暗调', '神秘');
        }
        
        if (motionAnalysis.motionIntensity === 'high') {
            summary.visualKeywords.push('动感', '活力');
        } else if (motionAnalysis.motionIntensity === 'low') {
            summary.visualKeywords.push('静态', '稳定');
        }
        
        if (summary.sceneCount > 5) {
            summary.visualKeywords.push('多场景');
        }
        
        return summary;
    }

    /**
     * 确定视觉风格
     * @param {Object} colorAnalysis - 颜色分析
     * @param {Object} brightnessAnalysis - 亮度分析
     * @returns {string} 视觉风格
     */
    determineVisualStyle(colorAnalysis, brightnessAnalysis) {
        if (colorAnalysis.colorTone === 'warm' && brightnessAnalysis.avgBrightness > 150) {
            return '温暖明亮';
        } else if (colorAnalysis.colorTone === 'cool' && brightnessAnalysis.avgBrightness < 100) {
            return '冷峻暗调';
        } else if (brightnessAnalysis.lightingPattern === 'dynamic') {
            return '光影变化';
        } else if (colorAnalysis.colorTone === 'neutral') {
            return '自然写实';
        } else {
            return '平衡协调';
        }
    }

    /**
     * 评估内容复杂度
     * @param {Array} frameData - 帧数据
     * @param {Array} sceneChanges - 场景变化
     * @param {Object} motionAnalysis - 运动分析
     * @returns {string} 复杂度级别
     */
    assessContentComplexity(frameData, sceneChanges, motionAnalysis) {
        let complexityScore = 0;
        
        // 场景变化贡献
        complexityScore += Math.min(sceneChanges.length * 10, 30);
        
        // 运动强度贡献
        if (motionAnalysis.motionIntensity === 'high') {
            complexityScore += 25;
        } else if (motionAnalysis.motionIntensity === 'medium') {
            complexityScore += 15;
        }
        
        // 边缘密度贡献
        const avgEdgeDensity = frameData.reduce((sum, frame) => sum + frame.edgeDensity, 0) / frameData.length;
        complexityScore += Math.min(avgEdgeDensity * 50, 25);
        
        if (complexityScore > 60) {
            return '高复杂度';
        } else if (complexityScore > 30) {
            return '中等复杂度';
        } else {
            return '低复杂度';
        }
    }

    /**
     * 推荐分类
     * @param {Object} colorAnalysis - 颜色分析
     * @param {Object} motionAnalysis - 运动分析
     * @returns {string} 推荐分类
     */
    recommendCategory(colorAnalysis, motionAnalysis) {
        if (motionAnalysis.motionIntensity === 'high' && colorAnalysis.colorTone === 'bright') {
            return 'commercial';
        } else if (colorAnalysis.colorTone === 'dark' || motionAnalysis.motionIntensity === 'low') {
            return 'artistic';
        } else {
            return 'documentary';
        }
    }

    /**
     * 生成推荐标签
     * @param {Object} contentSummary - 内容摘要
     * @returns {Array} 推荐标签
     */
    generateSuggestedTags(contentSummary) {
        const tags = [];
        
        // 基于视觉风格添加标签
        switch (contentSummary.visualStyle) {
            case '温暖明亮':
                tags.push('温暖', '阳光', '积极');
                break;
            case '冷峻暗调':
                tags.push('冷峻', '神秘', '深沉');
                break;
            case '光影变化':
                tags.push('光影', '变化', '艺术');
                break;
            case '自然写实':
                tags.push('自然', '写实', '真实');
                break;
        }
        
        // 基于复杂度添加标签
        switch (contentSummary.contentComplexity) {
            case '高复杂度':
                tags.push('丰富', '多层次', '细节');
                break;
            case '中等复杂度':
                tags.push('平衡', '适中');
                break;
            case '低复杂度':
                tags.push('简洁', '清晰', '直接');
                break;
        }
        
        // 基于视觉关键词添加标签
        tags.push(...contentSummary.visualKeywords);
        
        // 去重并限制数量
        return [...new Set(tags)].slice(0, 10);
    }

    /**
     * 推荐关键帧
     * @param {Array} frameData - 帧数据
     * @param {Array} sceneChanges - 场景变化
     * @returns {Array} 推荐的关键帧
     */
    recommendKeyFrames(frameData, sceneChanges) {
        const keyFrames = [];
        
        // 添加场景变化帧
        sceneChanges.forEach(change => {
            const frame = frameData.find(f => Math.abs(f.time - change.time) < 0.5);
            if (frame) {
                keyFrames.push({
                    time: frame.time,
                    type: 'scene_change',
                    score: change.score,
                    reason: '场景变化点'
                });
            }
        });
        
        // 添加最高对比度帧
        const maxContrastFrame = frameData.reduce((max, frame) => 
            frame.contrast > max.contrast ? frame : max
        );
        keyFrames.push({
            time: maxContrastFrame.time,
            type: 'high_contrast',
            score: maxContrastFrame.contrast,
            reason: '高对比度画面'
        });
        
        // 添加最亮和最暗帧
        const brightestFrame = frameData.reduce((max, frame) => 
            frame.brightness > max.brightness ? frame : max
        );
        const darkestFrame = frameData.reduce((min, frame) => 
            frame.brightness < min.brightness ? frame : min
        );
        
        keyFrames.push({
            time: brightestFrame.time,
            type: 'brightest',
            score: brightestFrame.brightness,
            reason: '最亮画面'
        });
        
        keyFrames.push({
            time: darkestFrame.time,
            type: 'darkest',
            score: darkestFrame.brightness,
            reason: '最暗画面'
        });
        
        // 按时间排序
        return keyFrames.sort((a, b) => a.time - b.time);
    }

    /**
     * 显示分析结果
     * @param {Object} analysisResults - 分析结果
     * @param {Function} callback - 回调函数
     */
    showAnalysisResults(analysisResults, callback) {
        // 移除已存在的分析结果界面
        const existingResults = document.getElementById('videoAnalysisResults');
        if (existingResults) {
            existingResults.remove();
        }

        // 创建分析结果HTML
        const resultsHtml = `
            <div id="videoAnalysisResults" class="video-analysis-results">
                <div class="analysis-results-content">
                    <div class="analysis-results-header">
                        <h3>视频内容分析结果</h3>
                        <button class="close-btn" onclick="this.closest('.video-analysis-results').remove()">&times;</button>
                    </div>
                    
                    <div class="analysis-sections">
                        <div class="analysis-section">
                            <h4>基本信息</h4>
                            <p>视频时长: ${this.formatTime(analysisResults.duration)}</p>
                            <p>场景数量: ${analysisResults.contentSummary.sceneCount}</p>
                            <p>视觉风格: ${analysisResults.contentSummary.visualStyle}</p>
                            <p>内容复杂度: ${analysisResults.contentSummary.contentComplexity}</p>
                            <p>推荐分类: ${analysisResults.contentSummary.recommendedCategory}</p>
                        </div>
                        
                        <div class="analysis-section">
                            <h4>颜色分析</h4>
                            <div class="color-palette">
                                ${analysisResults.colorAnalysis.dominantColors.map(color => 
                                    `<div class="color-swatch" style="background-color: ${color}" title="${color}"></div>`
                                ).join('')}
                            </div>
                            <p>整体色调: ${analysisResults.colorAnalysis.colorTone}</p>
                            <p>平均亮度: ${Math.round(analysisResults.colorAnalysis.avgBrightness)}</p>
                        </div>
                        
                        <div class="analysis-section">
                            <h4>推荐标签</h4>
                            <div class="suggested-tags">
                                ${analysisResults.suggestedTags.map(tag => 
                                    `<span class="tag">${tag}</span>`
                                ).join('')}
                            </div>
                        </div>
                        
                        <div class="analysis-section">
                            <h4>关键帧推荐</h4>
                            <div class="key-frames">
                                ${analysisResults.keyFrames.map(frame => 
                                    `<div class="key-frame-item">
                                        <span class="time">${this.formatTime(frame.time)}</span>
                                        <span class="type">${frame.reason}</span>
                                        <span class="score">评分: ${frame.score.toFixed(2)}</span>
                                    </div>`
                                ).join('')}
                            </div>
                        </div>
                    </div>
                    
                    <div class="analysis-actions">
                        <button class="btn btn-secondary" onclick="this.closest('.video-analysis-results').remove()">关闭</button>
                        <button class="btn btn-primary" onclick="applyAnalysisResults()">应用分析结果</button>
                    </div>
                </div>
            </div>
        `;

        // 添加到页面
        document.body.insertAdjacentHTML('beforeend', resultsHtml);

        // 保存分析结果和回调函数
        window.currentAnalysisResults = analysisResults;
        window.currentAnalysisCallback = callback;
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
}

// 全局实例
window.videoContentAnalyzer = new VideoContentAnalyzer();

// 应用分析结果的函数
function applyAnalysisResults() {
    if (window.currentAnalysisResults && window.currentAnalysisCallback) {
        window.currentAnalysisCallback(window.currentAnalysisResults);
    }
    
    // 关闭分析结果界面
    const results = document.getElementById('videoAnalysisResults');
    if (results) {
        results.remove();
    }
}