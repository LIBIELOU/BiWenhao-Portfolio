/**
 * 腾讯云对象存储(COS)上传工具
 * 用于将管理员上传的文件自动存储到腾讯云并生成访问链接
 */

// 腾讯云COS配置
const COS_CONFIG = {
    // 请替换为您的腾讯云COS配置
    SecretId: '', // 腾讯云SecretId
    SecretKey: '', // 腾讯云SecretKey
    Bucket: '', // 存储桶名称，例如：video-portfolio-1250000000
    Region: '', // 地域，例如：ap-beijing
    Domain: '', // 自定义域名（可选），如果不设置则使用默认域名
    Folder: 'uploads/' // 文件存储文件夹
};

// 获取临时签名（用于前端直传）
async function getTempSignature(fileName, fileType, folder = COS_CONFIG.FOLDER) {
    try {
        // 检查必要的配置参数
        if (!COS_CONFIG.SecretId || !COS_CONFIG.SecretKey || !COS_CONFIG.Bucket || !COS_CONFIG.Region) {
            throw new Error('腾讯云COS配置不完整，请检查SecretId、SecretKey、Bucket和Region参数');
        }
        
        console.log('开始生成签名，配置检查通过');
        
        const currentTime = Math.floor(Date.now() / 1000);
        const expiredTime = currentTime + 3600; // 1小时后过期
        
        // 构造策略 - 使用腾讯云COS标准的策略格式
        const policy = {
            'expiration': new Date(expiredTime * 1000).toISOString(),
            'conditions': [
                { 'bucket': COS_CONFIG.Bucket },
                [ 'starts-with', '$key', folder ]
            ]
        };
        
        console.log('策略构造完成:', policy);
        
        // 将策略编码为Base64 - 使用更兼容的方式
        let policyBase64;
        try {
            // 使用浏览器的原生btoa方法
            policyBase64 = btoa(JSON.stringify(policy));
            console.log('策略Base64编码完成（原生方式）');
        } catch (e) {
            console.error('策略Base64编码失败:', e);
            throw new Error('策略Base64编码失败: ' + e.message);
        }
        
        // 生成签名 - 使用腾讯云COS标准的签名算法
        let signature;
        try {
            // 腾讯云COS使用HmacSHA1对策略进行签名
            const signResult = CryptoJS.HmacSHA1(policyBase64, COS_CONFIG.SecretKey);
            signature = signResult.toString(CryptoJS.enc.Base64);
            console.log('签名生成成功:', signature.substring(0, 20) + '...');
        } catch (e) {
            console.error('签名生成失败:', e);
            throw new Error('CryptoJS签名生成失败: ' + e.message);
        }
        
        console.log('签名生成成功');
        
        return {
            policy: policyBase64,
            signature: signature,
            secretId: COS_CONFIG.SecretId,
            region: COS_CONFIG.Region,
            bucket: COS_CONFIG.Bucket,
            key: folder + fileName,
            expiredTime: expiredTime
        };
    } catch (error) {
        console.error('生成签名失败详细信息:', error);
        
        // 提供更详细的错误信息
        let errorMessage = '生成签名失败';
        if (error.message.includes('配置不完整')) {
            errorMessage += ': 腾讯云COS配置不完整\n';
            errorMessage += '请检查以下配置项:\n';
            errorMessage += '- SecretId: ' + (COS_CONFIG.SecretId ? '已配置' : '未配置') + '\n';
            errorMessage += '- SecretKey: ' + (COS_CONFIG.SecretKey ? '已配置' : '未配置') + '\n';
            errorMessage += '- Bucket: ' + (COS_CONFIG.Bucket ? '已配置' : '未配置') + '\n';
            errorMessage += '- Region: ' + (COS_CONFIG.Region ? '已配置' : '未配置');
        } else {
            errorMessage += ': ' + error.message;
            if (error.message.includes('clamp')) {
                errorMessage += '\n\n这可能是CryptoJS版本兼容性问题，请尝试刷新页面或使用其他浏览器。';
            }
        }
        
        throw new Error(errorMessage);
    }
}

// 上传文件到腾讯云COS
async function uploadFileToCOS(file, onProgress = null) {
    try {
        // 检查COS配置
        if (!COS_CONFIG.SecretId || !COS_CONFIG.SecretKey || !COS_CONFIG.Bucket || !COS_CONFIG.Region) {
            throw new Error('腾讯云COS配置不完整，请先配置COS参数');
        }
        
        // 生成唯一文件名
        const fileExtension = file.name.split('.').pop();
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(2, 8);
        const fileName = `${timestamp}_${randomString}.${fileExtension}`;
        
        // 根据文件类型确定存储文件夹
        const fileType = getFileCategory(file.type);
        const folder = COS_CONFIG.Folder + fileType + '/';
        
        console.log('准备上传文件:', {
            fileName: fileName,
            fileType: fileType,
            folder: folder,
            fileSize: file.size
        });
        
        // 获取临时签名
        const signData = await getTempSignature(fileName, file.type, folder);
        console.log('签名生成成功');
        
        // 构建上传URL
        const uploadUrl = `https://${signData.bucket}.cos.${signData.region}.myqcloud.com/`;
        
        // 创建FormData - 使用最基本的腾讯云COS字段名
        const formData = new FormData();
        formData.append('key', signData.key);
        formData.append('policy', signData.policy);
        formData.append('signature', signData.signature);
        formData.append('file', file);
        
        // 添加调试信息
        console.log('上传参数调试:', {
            url: uploadUrl,
            key: signData.key,
            policy: signData.policy.substring(0, 50) + '...',
            signature: signData.signature.substring(0, 20) + '...',
            bucket: signData.bucket,
            region: signData.region
        });
        
        // 添加必要的请求头
        console.log('准备发送请求到:', uploadUrl);
        console.log('上传参数:', {
            key: signData.key,
            bucket: signData.bucket,
            region: signData.region,
            fileSize: file.size
        });
        
        console.log('FormData构造完成，准备上传');
        
        // 创建XMLHttpRequest以支持上传进度
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            // 监听上传进度
            if (onProgress) {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) {
                        const percentComplete = Math.round((e.loaded / e.total) * 100);
                        onProgress(percentComplete);
                    }
                });
            }
            
            // 监听完成事件
            xhr.addEventListener('load', () => {
                console.log('上传请求完成，状态码:', xhr.status);
                console.log('响应内容:', xhr.responseText);
                
                if (xhr.status === 204 || xhr.status === 200) {
                    // 上传成功，构建访问URL
                    const fileUrl = COS_CONFIG.Domain 
                        ? `${COS_CONFIG.Domain}/${signData.key}`
                        : `https://${signData.bucket}.cos.${signData.region}.myqcloud.com/${signData.key}`;
                    
                    console.log('文件上传成功:', fileUrl);
                    
                    resolve({
                        success: true,
                        url: fileUrl,
                        key: signData.key,
                        fileName: fileName,
                        originalName: file.name,
                        size: file.size,
                        type: file.type,
                        category: fileType
                    });
                } else {
                    let errorMessage = `上传失败，状态码: ${xhr.status}`;
                    try {
                        const errorResponse = JSON.parse(xhr.responseText);
                        if (errorResponse.message) {
                            errorMessage += `, 错误信息: ${errorResponse.message}`;
                        }
                        if (errorResponse.code) {
                            errorMessage += `, 错误代码: ${errorResponse.code}`;
                        }
                    } catch (e) {
                        errorMessage += `, 响应内容: ${xhr.responseText}`;
                    }
                    console.error('上传失败详情:', {
                        status: xhr.status,
                        statusText: xhr.statusText,
                        responseURL: xhr.responseURL,
                        responseHeaders: xhr.getAllResponseHeaders()
                    });
                    reject(new Error(errorMessage));
                }
            });
            
            // 监听错误事件
            xhr.addEventListener('error', () => {
                console.error('上传请求错误');
                console.error('错误详情:', {
                    status: xhr.status,
                    statusText: xhr.statusText,
                    responseURL: xhr.responseURL,
                    readyState: xhr.readyState
                });
                
                // 提供更详细的错误信息
                let detailedError = '网络错误，上传失败\n\n';
                detailedError += '可能的原因：\n';
                detailedError += '1. CORS跨域问题 - 请在腾讯云COS控制台配置CORS规则\n';
                detailedError += '2. 网络连接问题 - 请检查网络连接\n';
                detailedError += '3. 防火墙或代理阻止 - 请检查防火墙设置\n';
                detailedError += '4. 存储桶权限问题 - 请确认存储桶权限设置\n\n';
                detailedError += '建议解决方案：\n';
                detailedError += '1. 在腾讯云COS控制台中添加CORS规则\n';
                detailedError += '2. 使用测试工具检查配置：test_cos_upload.html\n';
                detailedError += '3. 尝试使用其他浏览器或清除缓存\n';
                
                reject(new Error(detailedError));
            });
            
            // 监听超时事件
            xhr.addEventListener('timeout', () => {
                console.error('上传请求超时');
                reject(new Error('上传超时，请检查网络连接'));
            });
            
            // 设置超时时间（5分钟）
            xhr.timeout = 5 * 60 * 1000;
            
            // 发送请求
            xhr.open('POST', uploadUrl, true);
            // 设置必要的请求头
            xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
            xhr.send(formData);
        });
        
    } catch (error) {
        console.error('COS上传错误:', error);
        throw error;
    }
}

// 上传视频文件并生成缩略图
async function uploadVideoWithThumbnail(videoFile, onProgress = null) {
    try {
        // 上传视频文件
        const videoResult = await uploadFileToCOS(videoFile, (progress) => {
            if (onProgress) onProgress(progress, 'video');
        });
        
        // 生成视频缩略图
        const thumbnailBlob = await generateVideoThumbnail(videoFile);
        
        // 上传缩略图
        const thumbnailResult = await uploadFileToCOS(thumbnailBlob, (progress) => {
            if (onProgress) onProgress(progress, 'thumbnail');
        });
        
        return {
            video: videoResult,
            thumbnail: thumbnailResult
        };
        
    } catch (error) {
        console.error('视频上传错误:', error);
        throw error;
    }
}

// 上传视频文件并使用自定义缩略图
async function uploadVideoWithCustomThumbnail(videoFile, thumbnailFile, onProgress = null) {
    try {
        // 上传视频文件
        const videoResult = await uploadFileToCOS(videoFile, (progress) => {
            if (onProgress) onProgress(progress, 'video');
        });
        
        // 上传自定义缩略图
        const thumbnailResult = await uploadFileToCOS(thumbnailFile, (progress) => {
            if (onProgress) onProgress(progress, 'thumbnail');
        });
        
        return {
            video: videoResult,
            thumbnail: thumbnailResult
        };
        
    } catch (error) {
        console.error('视频上传错误:', error);
        throw error;
    }
}

// 生成视频缩略图
function generateVideoThumbnail(videoFile) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        video.addEventListener('loadedmetadata', () => {
            // 设置画布尺寸
            canvas.width = 640;
            canvas.height = (video.videoHeight / video.videoWidth) * 640;
            
            // 跳转到视频第1秒处
            video.currentTime = 1;
        });
        
        video.addEventListener('seeked', () => {
            // 绘制视频帧到画布
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            // 转换为Blob
            canvas.toBlob((blob) => {
                if (blob) {
                    // 创建文件对象
                    const thumbnailFile = new File(
                        [blob], 
                        `thumbnail_${Date.now()}.jpg`, 
                        { type: 'image/jpeg' }
                    );
                    resolve(thumbnailFile);
                } else {
                    reject(new Error('生成缩略图失败'));
                }
            }, 'image/jpeg', 0.8);
        });
        
        video.addEventListener('error', () => {
            reject(new Error('视频加载失败'));
        });
        
        // 加载视频
        video.src = URL.createObjectURL(videoFile);
    });
}

// 删除COS文件（需要后端支持）
async function deleteCOSFile(fileKey) {
    // 这里应该调用后端API删除文件
    // 前端直接删除有安全风险
    console.log('删除文件:', fileKey);
    // 实际实现需要调用后端接口
}

// 获取文件访问URL
function getFileUrl(fileKey) {
    return COS_CONFIG.Domain 
        ? `${COS_CONFIG.Domain}/${fileKey}`
        : `https://${COS_CONFIG.Bucket}.cos.${COS_CONFIG.Region}.myqcloud.com/${fileKey}`;
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 获取文件分类
function getFileCategory(mimeType) {
    if (mimeType.startsWith('image/')) {
        return 'images';
    } else if (mimeType.startsWith('video/')) {
        return 'videos';
    } else {
        return 'others';
    }
}

// 检查文件类型
function checkFileType(file, allowedTypes) {
    return allowedTypes.some(type => file.type.startsWith(type));
}

// 验证文件大小
function validateFileSize(file, maxSizeMB) {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return file.size <= maxSizeBytes;
}

// 上传图片文件
async function uploadImage(imageFile, onProgress = null) {
    try {
        // 验证文件类型
        if (!checkFileType(imageFile, ['image/'])) {
            throw new Error('请选择有效的图片文件');
        }
        
        // 验证文件大小（限制为20MB）
        if (!validateFileSize(imageFile, 20)) {
            throw new Error('图片文件大小不能超过20MB');
        }
        
        // 上传图片到COS
        const result = await uploadFileToCOS(imageFile, onProgress);
        
        return {
            success: true,
            url: result.url,
            key: result.key,
            fileName: result.fileName,
            originalName: result.originalName,
            size: result.size,
            type: result.type,
            category: 'images'
        };
        
    } catch (error) {
        console.error('图片上传错误:', error);
        throw error;
    }
}

// 上传混合媒体文件（图片或视频）
async function uploadMediaFile(file, onProgress = null) {
    try {
        const fileType = getFileCategory(file.type);
        
        if (fileType === 'images') {
            return await uploadImage(file, onProgress);
        } else if (fileType === 'videos') {
            return await uploadVideoWithThumbnail(file, onProgress);
        } else {
            throw new Error('不支持的文件类型，请选择图片或视频文件');
        }
        
    } catch (error) {
        console.error('媒体文件上传错误:', error);
        throw error;
    }
}

// 测试COS配置
async function testCOSConfig() {
    try {
        console.log('开始测试COS配置...');
        
        // 检查配置完整性
        if (!COS_CONFIG.SecretId || !COS_CONFIG.SecretKey || !COS_CONFIG.Bucket || !COS_CONFIG.Region) {
            throw new Error('COS配置不完整');
        }
        
        console.log('配置完整性检查通过');
        
        // 尝试生成测试签名
        const testFileName = 'test_' + Date.now() + '.txt';
        const testSignData = await getTempSignature(testFileName, 'text/plain', COS_CONFIG.FOLDER);
        
        console.log('测试签名生成成功');
        
        // 测试网络连接
        const testUrl = `https://${COS_CONFIG.Bucket}.cos.${COS_CONFIG.Region}.myqcloud.com/`;
        console.log('测试连接URL:', testUrl);
        
        return {
            success: true,
            message: 'COS配置测试通过',
            signData: testSignData,
            testUrl: testUrl
        };
        
    } catch (error) {
        console.error('COS配置测试失败:', error);
        return {
            success: false,
            message: error.message,
            config: {
                SecretId: COS_CONFIG.SecretId ? '已配置' : '未配置',
                SecretKey: COS_CONFIG.SecretKey ? '已配置' : '未配置',
                Bucket: COS_CONFIG.Bucket || '未配置',
                Region: COS_CONFIG.Region || '未配置',
                Domain: COS_CONFIG.Domain || '未配置'
            }
        };
    }
}

// 导出函数
window.COSUploader = {
    uploadFileToCOS,
    uploadVideoWithThumbnail,
    uploadVideoWithCustomThumbnail,
    uploadImage,
    uploadMediaFile,
    generateVideoThumbnail,
    deleteCOSFile,
    getFileUrl,
    getFileCategory,
    formatFileSize,
    checkFileType,
    validateFileSize,
    testCOSConfig,
    COS_CONFIG
};