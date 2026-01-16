// 缓存破坏工具 - 防止网站内容被缓存
(function() {
    'use strict';
    
    // 应用版本信息
    let appVersion = '1.0.0';
    let contentTimestamp = 0;
    let lastCheckTime = 0;
    
    // 检查间隔（毫秒）
    const CHECK_INTERVAL = 30000; // 30秒
    
    // 从服务器获取版本信息
    async function fetchVersionInfo() {
        try {
            const response = await fetch('/api/version');
            if (response.ok) {
                const data = await response.json();
                return data;
            }
        } catch (error) {
            console.warn('获取版本信息失败:', error);
        }
        return null;
    }
    
    // 检查版本更新
    async function checkVersionUpdate() {
        const currentTime = Date.now();
        
        // 避免频繁检查
        if (currentTime - lastCheckTime < CHECK_INTERVAL) {
            return false;
        }
        
        lastCheckTime = currentTime;
        
        const versionInfo = await fetchVersionInfo();
        if (!versionInfo) {
            return false;
        }
        
        const newVersion = versionInfo.version;
        const newTimestamp = versionInfo.contentTimestamp;
        
        // 检查内容是否更新
        if (newTimestamp > contentTimestamp) {
            console.log('检测到内容更新:', {
                oldTimestamp: contentTimestamp,
                newTimestamp: newTimestamp,
                version: newVersion
            });
            
            contentTimestamp = newTimestamp;
            appVersion = newVersion;
            
            return true;
        }
        
        return false;
    }
    
    // 更新资源版本参数
    function updateResourceVersions() {
        // 更新CSS链接
        const cssLinks = document.querySelectorAll('link[rel="stylesheet"]');
        cssLinks.forEach(link => {
            if (link.href && !link.href.includes('cdnjs') && !link.href.includes('googleapis')) {
                const url = new URL(link.href);
                if (!url.searchParams.has('v')) {
                    url.searchParams.set('v', appVersion);
                    link.href = url.toString();
                }
            }
        });
        
        // 更新JS脚本
        const scriptTags = document.querySelectorAll('script[src]');
        scriptTags.forEach(script => {
            if (script.src && !script.src.includes('cdnjs')) {
                const url = new URL(script.src);
                if (!url.searchParams.has('v')) {
                    url.searchParams.set('v', appVersion);
                    script.src = url.toString();
                }
            }
        });
    }
    
    // 强制刷新页面
    function forceRefresh() {
        // 清除所有可能的缓存
        if ('caches' in window) {
            caches.keys().then(function(names) {
                names.forEach(function(name) {
                    caches.delete(name);
                });
            });
        }
        
        // 添加时间戳并重新加载
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('t', Date.now());
        window.location.href = currentUrl.toString();
    }
    
    // 检查并处理内容更新
    async function handleContentUpdate() {
        const hasUpdate = await checkVersionUpdate();
        
        if (hasUpdate) {
            // 禁用自动刷新，改为只显示通知
            console.log('检测到内容更新');
            showNotification('检测到内容更新，请刷新页面查看最新内容', 'info');
            
            // 不再自动刷新页面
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
    }
    
    // 显示通知
    function showNotification(message, type = 'info') {
        // 检查是否已有通知容器
        let notificationContainer = document.getElementById('cache-busting-notification');
        if (!notificationContainer) {
            notificationContainer = document.createElement('div');
            notificationContainer.id = 'cache-busting-notification';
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
    
    // 初始化
    async function init() {
        console.log('初始化缓存破坏工具...');
        
        // 获取初始版本信息
        const versionInfo = await fetchVersionInfo();
        if (versionInfo) {
            appVersion = versionInfo.version;
            contentTimestamp = versionInfo.contentTimestamp;
            console.log('当前版本:', appVersion, '内容时间戳:', contentTimestamp);
        }
        
        // 更新资源版本
        updateResourceVersions();
        
        // 监听页面可见性变化
        document.addEventListener('visibilitychange', function() {
            if (!document.hidden) {
                // 页面重新获得焦点时，清除刷新标记并检查更新
                sessionStorage.removeItem('contentSyncReloaded');
                handleContentUpdate();
            }
        });
        
        // 定期检查更新
        setInterval(() => {
            // 偶尔清除刷新标记，避免长期不刷新
            if (Math.random() < 0.1) {
                sessionStorage.removeItem('contentSyncReloaded');
            }
            handleContentUpdate();
        }, CHECK_INTERVAL);
        
        // 暴露全局函数
        window.forceRefresh = forceRefresh;
        window.checkContentUpdate = handleContentUpdate;
        
        console.log('缓存破坏工具已加载');
        console.log('使用 forceRefresh() 强制刷新页面');
        console.log('使用 checkContentUpdate() 手动检查内容更新');
    }
    
    // 页面加载完成后初始化
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
})();