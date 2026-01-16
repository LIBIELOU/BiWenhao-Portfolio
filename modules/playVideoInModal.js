// 播放视频模态框函数
function playVideoInModal(videoUrl, title, description) {
    const videoTitle = document.getElementById('videoTitle');
    const videoDescription = document.getElementById('videoDescription');
    const videoPlayer = document.getElementById('videoPlayer');
    const videoDuration = document.getElementById('videoDuration');
    const videoYear = document.getElementById('videoYear');
    const downloadBtn = document.getElementById('downloadBtn');
    const shareBtn = document.getElementById('shareBtn');
    const videoPlayerElement = videoPlayer ? videoPlayer.closest('.video-player') : null;
    
    // 设置内容
    if (videoTitle) videoTitle.textContent = title;
    if (videoDescription) videoDescription.textContent = description;
    
    // 重置视频播放器尺寸
    if (videoPlayerElement) {
        videoPlayerElement.style.width = '';
        videoPlayerElement.style.height = '';
        videoPlayerElement.classList.remove('landscape-video');
        videoPlayerElement.classList.remove('portrait-video');
    }
    
    // 设置视频源
    videoPlayer.src = videoUrl;
    videoPlayer.load();
    
    // 重置视频样式
    videoPlayer.style.width = '100%';
    videoPlayer.style.height = '100%';
    videoPlayer.style.position = 'relative';
    videoPlayer.style.top = 'auto';
    videoPlayer.style.left = 'auto';
    videoPlayer.style.transform = 'none';
    videoPlayer.style.objectFit = 'contain';
    
    // 添加视频元数据加载事件，自动调整视频尺寸
    videoPlayer.addEventListener('loadedmetadata', function() {
        const videoAspectRatio = videoPlayer.videoWidth / videoPlayer.videoHeight;
        
        // 获取视频播放器的实际尺寸
        const videoPlayerElement = videoPlayer.closest('.video-player');
        if (videoPlayerElement) {
            const playerWidth = videoPlayerElement.clientWidth;
            const playerHeight = videoPlayerElement.clientHeight;
            const playerAspectRatio = playerWidth / playerHeight;
            
            console.log('视频宽高比:', videoAspectRatio);
            console.log('播放器宽高比:', playerAspectRatio);
            console.log('视频尺寸:', videoPlayer.videoWidth, 'x', videoPlayer.videoHeight);
            console.log('播放器尺寸:', playerWidth, 'x', playerHeight);
            
            // 判断是否为横屏视频（宽度 > 高度）
            if (videoPlayer.videoWidth > videoPlayer.videoHeight) {
                // 横屏视频：设置为 854x480
                videoPlayerElement.classList.add('landscape-video');
                videoPlayerElement.style.width = '854px';
                videoPlayerElement.style.height = '480px';
                videoPlayer.style.objectFit = 'contain';
                videoPlayer.style.width = '100%';
                videoPlayer.style.height = '100%';
                console.log('横屏视频：设置为 854x480');
            } else if (videoPlayer.videoHeight > videoPlayer.videoWidth) {
                // 竖屏视频：设置为 480x854
                videoPlayerElement.classList.add('portrait-video');
                videoPlayerElement.style.width = '480px';
                videoPlayerElement.style.height = '854px';
                videoPlayer.style.objectFit = 'contain';
                videoPlayer.style.width = '100%';
                videoPlayer.style.height = '100%';
                console.log('竖屏视频：设置为 480x854');
            } else {
                // 方形视频：保持默认
                videoPlayerElement.classList.remove('landscape-video');
                videoPlayerElement.classList.remove('portrait-video');
                console.log('方形视频：保持默认');
            }
        }
    });
    
    // 设置下载按钮
    if (downloadBtn) {
        downloadBtn.onclick = () => {
            const link = document.createElement('a');
            link.href = videoUrl;
            link.download = `${title}.mp4`;
            link.click();
        };
    }
    
    // 设置分享按钮
    if (shareBtn) {
        shareBtn.onclick = () => {
            if (navigator.share) {
                navigator.share({
                    title: title,
                    text: description,
                    url: window.location.href
                });
            } else {
                // 复制链接到剪贴板
                navigator.clipboard.writeText(window.location.href);
                showNotification('链接已复制到剪贴板');
            }
        };
    }
    
    // 显示模态框
    const modal = document.getElementById('videoModal');
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

// 关闭视频模态框函数
function closeVideoModal() {
    const modal = document.getElementById('videoModal');
    const videoPlayer = document.getElementById('videoPlayer');
    const videoPlayerElement = videoPlayer ? videoPlayer.closest('.video-player') : null;
    
    if (modal) {
        modal.style.display = 'none';
    }
    
    if (videoPlayer) {
        videoPlayer.pause();
        videoPlayer.currentTime = 0;
    }
    
    // 重置视频播放器尺寸
    if (videoPlayerElement) {
        videoPlayerElement.style.width = '';
        videoPlayerElement.style.height = '';
        videoPlayerElement.classList.remove('landscape-video');
        videoPlayerElement.classList.remove('portrait-video');
    }
    
    document.body.style.overflow = 'auto';
}