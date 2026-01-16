// 内容同步管理器 - 确保管理员修改的内容在所有设备上同步
(function() {
    'use strict';
    
    // 同步配置
    const SYNC_CONFIG = {
        // 同步间隔时间（毫秒）
        syncInterval: 15000, // 15秒
        // 最小同步间隔（毫秒）
        minSyncInterval: 5000, // 5秒
        // 重试间隔（毫秒）
        retryInterval: 30000, // 30秒
        // 最大重试次数
        maxRetries: 3
    };
    
    // 状态变量
    let lastSyncTime = 0;
    let lastContentTimestamp = 0;
    let syncTimer = null;
    let retryCount = 0;
    let isSyncing = false;
    
    // 获取内容时间戳
    async function fetchContentTimestamp() {
        try {
            const response = await fetch('/api/content-timestamp', {
                method: 'GET',
                headers: {
                    'Cache-Control': 'no-cache',
                    'Pragma': 'no-cache'
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                return data.timestamp;
            }
        } catch (error) {
            console.warn('获取内容时间戳失败:', error);
        }
        return null;
    }
    
    // 获取应用版本信息
    async function fetchVersionInfo() {
        try {
            const response = await fetch('/api/version', {
                method: 'GET',
                headers: {
                    'Cache-Control': 'no-cache',
                    'Pragma': 'no-cache'
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.warn('获取版本信息失败:', error);
        }
        return null;
    }
    
    // 检查内容更新
    async function checkContentUpdate() {
        if (isSyncing) {
            return false;
        }
        
        isSyncing = true;
        
        try {
            const currentTime = Date.now();
            
            // 避免频繁同步
            if (currentTime - lastSyncTime < SYNC_CONFIG.minSyncInterval) {
                return false;
            }
            
            // 获取最新的内容时间戳
            const newTimestamp = await fetchContentTimestamp();
            if (!newTimestamp) {
                return false;
            }
            
            // 检查是否有更新
            if (newTimestamp > lastContentTimestamp) {
                console.log('检测到内容更新:', {
                    oldTimestamp: lastContentTimestamp,
                    newTimestamp: newTimestamp,
                    diff: newTimestamp - lastContentTimestamp
                });
                
                lastContentTimestamp = newTimestamp;
                lastSyncTime = currentTime;
                retryCount = 0;
                
                return true;
            }
            
            lastSyncTime = currentTime;
            return false;
            
        } catch (error) {
            console.error('检查内容更新失败:', error);
            retryCount++;
            return false;
        } finally {
            isSyncing = false;
        }
    }
    
    // 处理内容更新
    function handleContentUpdate() {
        // 禁用自动刷新，改为只显示通知
        console.log('检测到内容更新');
        showNotification('检测到内容更新，请刷新页面查看最新内容', 'info');
        
        // 不再自动刷新页面，让用户自己决定何时刷新
        // if (!sessionStorage.getItem('contentSyncReloaded')) {
        //     sessionStorage.setItem('contentSyncReloaded', 'true');
        //     console.log('内容已更新，正在刷新页面...');
        //     
        //     // 显示通知
        //     showNotification('检测到内容更新，正在刷新...', 'info');
        //     
        //     // 延迟刷新，给用户一点时间看到通知
        //     setTimeout(() => {
        //         window.location.reload(true);
        //     }, 1000);
        // }
    }
    
    // 同步内容
    async function syncContent() {
        const hasUpdate = await checkContentUpdate();
        
        if (hasUpdate) {
            handleContentUpdate();
        } else if (retryCount > 0 && retryCount < SYNC_CONFIG.maxRetries) {
            // 如果有重试次数，延迟重试
            console.log(`同步失败，将在 ${SYNC_CONFIG.retryInterval / 1000} 秒后重试 (${retryCount}/${SYNC_CONFIG.maxRetries})`);
            setTimeout(() => {
                syncContent();
            }, SYNC_CONFIG.retryInterval);
        }
    }
    
    // 启动自动同步
    function startAutoSync() {
        // 立即执行一次同步
        syncContent();
        
        // 设置定时同步
        if (syncTimer) {
            clearInterval(syncTimer);
        }
        
        syncTimer = setInterval(() => {
            syncContent();
        }, SYNC_CONFIG.syncInterval);
        
        console.log('已启动自动内容同步，间隔:', SYNC_CONFIG.syncInterval / 1000, '秒');
    }
    
    // 停止自动同步
    function stopAutoSync() {
        if (syncTimer) {
            clearInterval(syncTimer);
            syncTimer = null;
            console.log('已停止自动内容同步');
        }
    }
    
    // 手动触发同步
    async function manualSync() {
        console.log('手动触发内容同步...');
        const hasUpdate = await checkContentUpdate();
        
        if (hasUpdate) {
            showNotification('检测到内容更新', 'success');
            handleContentUpdate();
        } else {
            showNotification('内容已是最新', 'info');
        }
        
        return hasUpdate;
    }
    
    // 显示通知
    function showNotification(message, type = 'info') {
        // 检查是否已有通知容器
        let notificationContainer = document.getElementById('content-sync-notification');
        if (!notificationContainer) {
            notificationContainer = document.createElement('div');
            notificationContainer.id = 'content-sync-notification';
            notificationContainer.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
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
    
    // 初始化
    async function init() {
        console.log('初始化内容同步管理器...');
        
        // 获取初始内容时间戳
        const initialTimestamp = await fetchContentTimestamp();
        if (initialTimestamp) {
            lastContentTimestamp = initialTimestamp;
            console.log('初始内容时间戳:', lastContentTimestamp);
        }
        
        // 监听页面可见性变化
        document.addEventListener('visibilitychange', function() {
            if (!document.hidden) {
                // 页面重新获得焦点时，清除刷新标记并检查更新
                sessionStorage.removeItem('contentSyncReloaded');
                syncContent();
            }
        });
        
        // 监听页面获得焦点
        window.addEventListener('focus', function() {
            sessionStorage.removeItem('contentSyncReloaded');
            syncContent();
        });
        
        // 监听网络状态变化
        window.addEventListener('online', function() {
            console.log('网络已恢复，检查内容更新...');
            syncContent();
        });
        
        // 启动自动同步
        startAutoSync();
        
        // 暴露全局函数
        window.forceSync = manualSync;
        window.startContentSync = startAutoSync;
        window.stopContentSync = stopAutoSync;
        
        console.log('内容同步管理器已加载');
        console.log('使用 forceSync() 手动触发同步');
        console.log('使用 startContentSync() 启动自动同步');
        console.log('使用 stopContentSync() 停止自动同步');
    }
    
    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();