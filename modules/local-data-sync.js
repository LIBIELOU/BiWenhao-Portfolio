// 本地数据同步模块 - 将浏览器本地存储数据同步到项目文件
(function() {
    'use strict';
    
    // 数据同步配置
    const SYNC_CONFIG = {
        // 需要同步的本地存储键名
        storageKeys: [
            'portfolioData',      // 视频作品数据
            'imageData',          // 图片作品数据
            'contentData',        // 网站内容数据
            'slideData',          // 幻灯片数据
            'resumeContent',      // 简历内容
            'aboutContent',       // 关于页面内容
            'cosConfig'           // 腾讯云COS配置
        ],
        // 同步间隔（毫秒）
        syncInterval: 30000,     // 30秒自动同步一次
        // 项目数据文件路径
        dataFilePath: './data/local-storage-data.json',
        // 备份文件数量
        maxBackupFiles: 5
    };
    
    // 上次同步时间戳
    let lastSyncTime = 0;
    // 同步定时器
    let syncTimer = null;
    // 是否正在同步
    let isSyncing = false;
    
    // 获取当前时间戳
    function getCurrentTimestamp() {
        return new Date().toISOString();
    }
    
    // 从本地存储读取所有需要同步的数据
    function readAllLocalStorageData() {
        const data = {
            timestamp: getCurrentTimestamp(),
            data: {}
        };
        
        SYNC_CONFIG.storageKeys.forEach(key => {
            try {
                const value = localStorage.getItem(key);
                if (value !== null) {
                    data.data[key] = value;
                }
            } catch (error) {
                console.warn(`读取本地存储数据失败 [${key}]:`, error);
            }
        });
        
        return data;
    }
    
    // 将数据写入本地存储
    function writeDataToLocalStorage(data) {
        if (!data || !data.data) return;
        
        Object.keys(data.data).forEach(key => {
            try {
                localStorage.setItem(key, data.data[key]);
            } catch (error) {
                console.warn(`写入本地存储数据失败 [${key}]:`, error);
            }
        });
    }
    
    // 保存数据到项目文件（通过服务器API）
    async function saveDataToProjectFile(data) {
        try {
            const response = await fetch('/api/save-local-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) {
                throw new Error(`保存失败: ${response.status}`);
            }
            
            const result = await response.json();
            console.log('数据已同步到项目文件:', result);
            
            // 显示同步成功通知
            if (result.message) {
                showNotification(result.message, 'success');
            }
            
            return true;
        } catch (error) {
            console.error('保存数据到项目文件失败:', error);
            // showNotification('数据同步失败: ' + error.message, 'error'); // 静态版本禁用数据同步失败提示
            return false;
        }
    }
    
    // 从项目文件加载数据
    async function loadDataFromProjectFile() {
        try {
            const response = await fetch('/api/load-local-data');
            if (!response.ok) {
                if (response.status === 404) {
                    console.log('项目数据文件不存在，将使用本地存储数据');
                    return null;
                }
                throw new Error(`加载失败: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('已从项目文件加载数据:', data);
            return data;
        } catch (error) {
            console.error('从项目文件加载数据失败:', error);
            return null;
        }
    }
    
    // 同步数据到项目文件
    async function syncDataToProject() {
        if (isSyncing) {
            console.log('正在同步中，跳过本次同步');
            return;
        }
        
        isSyncing = true;
        
        try {
            // 读取本地存储数据
            const localData = readAllLocalStorageData();
            
            // 检查是否有数据需要同步
            const hasData = Object.keys(localData.data).length > 0;
            if (!hasData) {
                console.log('没有数据需要同步');
                return;
            }
            
            // 保存到项目文件
            const success = await saveDataToProjectFile(localData);
            
            if (success) {
                lastSyncTime = Date.now();
                console.log('数据同步完成');
            }
        } catch (error) {
            console.error('数据同步失败:', error);
        } finally {
            isSyncing = false;
        }
    }
    
    // 从项目文件加载数据到本地存储
    async function loadDataFromProject() {
        try {
            const projectData = await loadDataFromProjectFile();
            
            if (projectData && projectData.data) {
                writeDataToLocalStorage(projectData);
                console.log('已从项目文件同步数据到本地存储');
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('从项目文件加载数据失败:', error);
            return false;
        }
    }
    
    // 启动自动同步
    function startAutoSync() {
        // 立即执行一次同步
        syncDataToProject();
        
        // 设置定时同步
        if (syncTimer) {
            clearInterval(syncTimer);
        }
        
        syncTimer = setInterval(() => {
            syncDataToProject();
        }, SYNC_CONFIG.syncInterval);
        
        console.log('已启动自动数据同步，间隔:', SYNC_CONFIG.syncInterval / 1000, '秒');
    }
    
    // 停止自动同步
    function stopAutoSync() {
        if (syncTimer) {
            clearInterval(syncTimer);
            syncTimer = null;
            console.log('已停止自动数据同步');
        }
    }
    
    // 手动触发同步
    function manualSync() {
        syncDataToProject();
    }
    
    // 监听本地存储变化
    function setupStorageListener() {
        window.addEventListener('storage', (e) => {
            if (SYNC_CONFIG.storageKeys.includes(e.key)) {
                console.log('检测到本地存储变化:', e.key);
                // 延迟一点时间再同步，避免频繁操作
                setTimeout(() => {
                    syncDataToProject();
                }, 1000);
            }
        });
    }
    
    // 监听页面卸载事件，确保数据同步
    function setupBeforeUnloadListener() {
        window.addEventListener('beforeunload', () => {
            // 同步数据（使用同步方式，因为页面即将卸载）
            const data = readAllLocalStorageData();
            navigator.sendBeacon('/api/save-local-data', JSON.stringify(data));
        });
    }
    
    // 初始化同步模块
    function init() {
        console.log('初始化本地数据同步模块');
        
        // 防止重复初始化
        if (window.localDataSyncInitialized) {
            console.log('本地数据同步模块已初始化，跳过');
            return;
        }
        window.localDataSyncInitialized = true;
        
        // 页面加载时先从项目文件加载数据
        loadDataFromProject().then((loaded) => {
            if (loaded) {
                console.log('已从项目文件加载数据');
                // 不再自动刷新页面
                // sessionStorage.setItem('dataLoaded', 'true');
                // setTimeout(() => {
                //     if (!sessionStorage.getItem('pageReloaded')) {
                //         sessionStorage.setItem('pageReloaded', 'true');
                //         window.location.reload();
                //     }
                // }, 1000);
            }
            // 直接启动自动同步，不刷新页面
            startAutoSync();
        });
        
        // 设置监听器
        setupStorageListener();
        setupBeforeUnloadListener();
    }
    
    // 显示通知函数
    function showNotification(message, type = 'info') {
        // 检查是否已有通知容器
        let notificationContainer = document.getElementById('notification-container');
        if (!notificationContainer) {
            notificationContainer = document.createElement('div');
            notificationContainer.id = 'notification-container';
            notificationContainer.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                max-width: 300px;
            `;
            document.body.appendChild(notificationContainer);
        }
        
        // 创建通知元素
        const notification = document.createElement('div');
        notification.style.cssText = `
            padding: 12px 16px;
            margin-bottom: 10px;
            border-radius: 4px;
            color: white;
            font-size: 14px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        `;
        
        // 根据类型设置背景色
        switch (type) {
            case 'success':
                notification.style.backgroundColor = '#28a745';
                break;
            case 'error':
                notification.style.backgroundColor = '#dc3545';
                break;
            case 'warning':
                notification.style.backgroundColor = '#ffc107';
                notification.style.color = '#212529';
                break;
            default:
                notification.style.backgroundColor = '#17a2b8';
        }
        
        notification.textContent = message;
        notificationContainer.appendChild(notification);
        
        // 显示动画
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 10);
        
        // 自动隐藏
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    // 公共API
    window.LocalDataSync = {
        init: init,
        sync: syncDataToProject,
        load: loadDataFromProject,
        startAutoSync: startAutoSync,
        stopAutoSync: stopAutoSync,
        manualSync: manualSync,
        showNotification: showNotification,
        getStatus: () => ({
            lastSyncTime,
            isSyncing,
            storageKeys: SYNC_CONFIG.storageKeys
        })
    };
    
    // 页面加载完成后自动初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();