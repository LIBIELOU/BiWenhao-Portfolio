// 内容导入导出功能
(function() {
    'use strict';
    
    // 导出内容到文件
    function exportContentToFile() {
        try {
            // 收集所有相关数据
            const exportData = {
                timestamp: new Date().toISOString(),
                version: "1.0.0",
                data: {}
            };
            
            // 导出所有本地存储的数据
            const storageKeys = [
                'portfolioData', 'imageData', 'contentData', 'slideData', 
                'resumeContent', 'aboutContent', 'cosConfig', 'contactData'
            ];
            
            storageKeys.forEach(key => {
                const value = localStorage.getItem(key);
                if (value) {
                    try {
                        exportData.data[key] = JSON.parse(value);
                    } catch (e) {
                        exportData.data[key] = value;
                    }
                }
            });
            
            // 如果有websiteContent也导出
            const websiteContent = localStorage.getItem('websiteContent');
            if (websiteContent) {
                try {
                    exportData.data.websiteContent = JSON.parse(websiteContent);
                } catch (e) {
                    exportData.data.websiteContent = websiteContent;
                }
            }
            
            const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `website-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showNotification('内容已导出', 'success');
        } catch (error) {
            console.error('导出失败:', error);
            showNotification('导出失败', 'error');
        }
    }
    
    // 从文件导入内容
    function importContentFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const content = JSON.parse(e.target.result);
                    
                    // 支持新旧两种格式
                    let importData;
                    if (content.data) {
                        // 新格式（包含data字段）
                        importData = content.data;
                    } else if (content.meta && content.website) {
                        // 旧格式（直接是websiteContent）
                        importData = { websiteContent: content };
                    } else {
                        throw new Error('文件格式不正确');
                    }
                    
                    // 导入数据到localStorage
                    Object.keys(importData).forEach(key => {
                        const value = importData[key];
                        if (typeof value === 'object') {
                            localStorage.setItem(key, JSON.stringify(value));
                        } else {
                            localStorage.setItem(key, value);
                        }
                    });
                    
                    // 内容已导入到本地
                    showNotification('内容已导入到本地', 'success');
                    resolve(content);
                    
                    // 刷新页面内容
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                    
                } catch (error) {
                    console.error('导入失败:', error);
                    showNotification('导入失败：' + error.message, 'error');
                    reject(error);
                }
            };
            reader.readAsText(file);
        });
    }
    
    // 添加导入导出按钮到管理员界面
    function addImportExportButtons() {
        const adminPanel = document.querySelector('.admin-panel');
        if (!adminPanel) return;
        
        const buttonContainer = document.createElement('div');
        buttonContainer.className = 'import-export-buttons';
        buttonContainer.style.cssText = `
            margin: 20px 0;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 5px;
            border: 1px solid #dee2e6;
        `;
        
        const exportBtn = document.createElement('button');
        exportBtn.textContent = '导出内容';
        exportBtn.className = 'btn btn-primary';
        exportBtn.style.cssText = `
            margin-right: 10px;
            padding: 8px 16px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        `;
        exportBtn.onclick = exportContentToFile;
        
        const importBtn = document.createElement('button');
        importBtn.textContent = '导入内容';
        importBtn.className = 'btn btn-secondary';
        importBtn.style.cssText = `
            margin-right: 10px;
            padding: 8px 16px;
            background: #6c757d;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        `;
        importBtn.onclick = () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) {
                    importContentFromFile(file);
                }
            };
            input.click();
        };
        
        const syncBtn = document.createElement('button');
        syncBtn.textContent = '同步到首页';
        syncBtn.className = 'btn btn-success';
        syncBtn.style.cssText = `
            padding: 8px 16px;
            background: #28a745;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            margin-right: 10px;
        `;
        syncBtn.onclick = () => {
            if (window.LocalDataSync) {
                window.LocalDataSync.manualSync();
            } else {
                showNotification('同步模块未加载', 'error');
            }
        };
        
        const syncFromServerBtn = document.createElement('button');
        syncFromServerBtn.textContent = '从服务器同步';
        syncFromServerBtn.className = 'btn btn-info';
        syncFromServerBtn.style.cssText = `
            padding: 8px 16px;
            background: #17a2b8;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        `;
        syncFromServerBtn.onclick = () => {
            if (window.RefreshControl) {
                window.RefreshControl.forceSyncFromServer();
            } else {
                showNotification('刷新控制模块未加载', 'error');
            }
        };
        
        const title = document.createElement('h4');
        title.textContent = '内容管理';
        title.style.cssText = `
            margin: 0 0 10px 0;
            font-size: 16px;
            color: #333;
        `;
        
        const description = document.createElement('p');
        description.textContent = '导出内容可以备份数据，导入内容可以恢复数据，同步到首页会将内容保存到服务器，从服务器同步可以获取其他浏览器编辑的最新内容。';
        description.style.cssText = `
            margin: 0 0 10px 0;
            font-size: 14px;
            color: #666;
        `;
        
        buttonContainer.appendChild(title);
        buttonContainer.appendChild(description);
        buttonContainer.appendChild(exportBtn);
        buttonContainer.appendChild(importBtn);
        buttonContainer.appendChild(syncBtn);
        buttonContainer.appendChild(syncFromServerBtn);
        
        // 添加到管理员面板
        const firstSection = adminPanel.querySelector('div');
        if (firstSection) {
            adminPanel.insertBefore(buttonContainer, firstSection);
        } else {
            adminPanel.appendChild(buttonContainer);
        }
    }
    
    // 页面加载时添加按钮
    document.addEventListener('DOMContentLoaded', function() {
        // 等待管理员面板加载
        setTimeout(() => {
            addImportExportButtons();
        }, 1000);
        
        // 清除刷新标记
        sessionStorage.removeItem('pageReloaded');
        sessionStorage.removeItem('contentSyncReloaded');
        sessionStorage.removeItem('dataLoaded');
    });
    
    // 公共API
    window.ContentImportExport = {
        export: exportContentToFile,
        import: importContentFromFile
    };
    
})();