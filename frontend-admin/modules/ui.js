/**
 * UI 工具模块
 * 封装通用 UI 操作和交互反馈
 */
const UI = {
    /**
     * Toast 提示
     * @param {string} message - 提示消息
     * @param {string} type - 类型：success/error/warning/info
     * @param {number} duration - 显示时长（毫秒）
     */
    showToast(message, type = 'success', duration = 3000) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.setAttribute('role', 'alert');
        toast.setAttribute('aria-live', 'polite');
        toast.innerHTML = `
            <span class="toast-icon">${icons[type] || icons.info}</span>
            <span class="toast-message">${this.escapeHtml(message)}</span>
            <button class="toast-close" onclick="this.parentElement.remove()" aria-label="关闭">×</button>
        `;
        document.body.appendChild(toast);

        // 自动关闭
        setTimeout(() => {
            if (toast.parentElement) {
                toast.style.animation = 'slideIn 0.3s ease reverse';
                setTimeout(() => toast.remove(), 300);
            }
        }, duration);
    },

    /**
     * 显示加载遮罩
     * @param {string} message - 加载提示
     * @returns {HTMLElement} 遮罩元素
     */
    showLoading(message = '加载中...') {
        const existing = document.querySelector('.loading-overlay');
        if (existing) existing.remove();

        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-content">
                <div class="loading-spinner"></div>
                <div class="loading-text">${this.escapeHtml(message)}</div>
            </div>
        `;
        document.body.appendChild(overlay);
        return overlay;
    },

    /**
     * 隐藏加载遮罩
     */
    hideLoading() {
        const overlay = document.querySelector('.loading-overlay');
        if (overlay) {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.remove(), 200);
        }
    },

    /**
     * 按钮加载状态
     * @param {HTMLElement} btn - 按钮元素
     * @param {boolean} loading - 是否加载中
     * @param {string} loadingText - 加载时文本
     */
    setButtonLoading(btn, loading, loadingText = '处理中...') {
        if (loading) {
            btn.dataset.originalText = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = `<span class="loading"></span> ${loadingText}`;
        } else {
            btn.disabled = false;
            btn.innerHTML = btn.dataset.originalText || btn.innerHTML;
        }
    },

    /**
     * HTML 转义防 XSS
     * @param {string} str - 原始字符串
     * @returns {string}
     */
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        const div = document.createElement('div');
        div.textContent = String(str);
        return div.innerHTML;
    },

    /**
     * 数字动画
     * @param {string} elementId - 元素 ID
     * @param {number} target - 目标值
     * @param {number} duration - 动画时长
     */
    animateNumber(elementId, target, duration = 600) {
        const el = document.getElementById(elementId);
        if (!el) return;
        
        const start = parseFloat(el.textContent) || 0;
        const startTime = performance.now();

        function update(time) {
            const progress = Math.min((time - startTime) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4);
            const current = start + (target - start) * ease;
            el.textContent = Number.isInteger(target) ? Math.round(current) : current.toFixed(1);
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    },

    /**
     * 防抖
     * @param {Function} func - 要防抖的函数
     * @param {number} wait - 等待时间
     * @returns {Function}
     */
    debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    },

    /**
     * 节流
     * @param {Function} func - 要节流的函数
     * @param {number} limit - 时间限制
     * @returns {Function}
     */
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    /**
     * 获取分数样式类
     * @param {number} score - 分数
     * @returns {string}
     */
    getScoreClass(score) {
        if (score >= 90) return 'score-excellent';
        if (score >= 80) return 'score-good';
        if (score >= 60) return 'score-average';
        return 'score-poor';
    },

    /**
     * 头像颜色
     */
    avatarColors: [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    ],

    /**
     * 获取头像颜色
     * @param {number} index - 索引
     * @returns {string}
     */
    getAvatarColor(index) {
        return this.avatarColors[index % this.avatarColors.length];
    },

    /**
     * 格式化日期
     * @param {Date|string} date - 日期
     * @returns {string}
     */
    formatDate(date) {
        const d = new Date(date);
        return d.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    },

    /**
     * 复制到剪贴板
     * @param {string} text - 要复制的文本
     * @returns {Promise<boolean>}
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('已复制到剪贴板', 'success');
            return true;
        } catch (err) {
            this.showToast('复制失败', 'error');
            return false;
        }
    },

    /**
     * 滚动到元素
     * @param {string|HTMLElement} target - 目标元素或选择器
     */
    scrollTo(target) {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = UI;
}
