// 显示/隐藏保存和分享按钮
function toggleResumeButtons(show) {
    const saveBtn = document.getElementById('saveResumeBtn');
    const shareBtn = document.getElementById('shareResumeBtn');
    
    if (saveBtn) {
        saveBtn.style.display = show ? 'inline-block' : 'none';
    }
    if (shareBtn) {
        shareBtn.style.display = show ? 'inline-block' : 'none';
    }
}

// 修改toggleResumeSidebar函数以显示/隐藏按钮
function toggleResumeSidebarWithButtons() {
    const sidebar = document.getElementById('resumeSidebar');
    const overlay = document.getElementById('resumeOverlay');
    const toggleBtn = document.querySelector('.resume-toggle');
    const body = document.body;
    
    if (!sidebar || !overlay || !toggleBtn) {
        console.error('找不到必要的元素');
        return;
    }
    
    try {
        if (sidebar.classList.contains('open')) {
            // 关闭简历
            sidebar.classList.remove('open');
            overlay.classList.remove('show');
            toggleBtn.classList.remove('active');
            body.classList.remove('resume-open');
            toggleResumeButtons(false);
        } else {
            // 打开简历
            sidebar.classList.add('open');
            overlay.classList.add('show');
            toggleBtn.classList.add('active');
            body.classList.add('resume-open');
            toggleResumeButtons(true);
        }
    } catch (error) {
        console.error('切换简历侧边栏时出错:', error);
    }
}