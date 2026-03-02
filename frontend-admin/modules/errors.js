/**
 * 错误处理模块
 * 统一管理前端错误提示和处理
 */
const Errors = {
    // 错误消息映射
    messages: {
        // 网络错误
        'network': '网络连接失败，请检查网络后重试',
        'timeout': '请求超时，请稍后重试',
        'server': '服务器繁忙，请稍后重试',
        
        // 认证错误
        'auth_expired': '登录已过期，请重新登录',
        'auth_invalid': '用户名或密码错误',
        'auth_required': '请先登录',
        
        // 数据验证错误
        'student_id_empty': '请输入学号',
        'student_id_format': '学号格式不正确（3-20位字母数字）',
        'student_id_exists': '该学号已存在',
        'name_empty': '请输入姓名',
        'name_too_long': '姓名不能超过50个字符',
        'score_invalid': '成绩必须在0-100之间',
        
        // 文件错误
        'file_type': '请选择正确的文件格式',
        'file_size': '文件大小超出限制',
        'file_empty': '请选择要上传的文件',
        
        // 操作错误
        'delete_confirm': '确定要删除吗？此操作不可恢复',
        'save_failed': '保存失败，请重试',
        'load_failed': '数据加载失败，请刷新页面'
    },

    /**
     * 获取错误消息
     * @param {string} code - 错误代码
     * @param {string} fallback - 默认消息
     * @returns {string}
     */
    getMessage(code, fallback = '操作失败，请重试') {
        return this.messages[code] || fallback;
    },

    /**
     * 显示错误提示
     * @param {string} code - 错误代码或消息
     */
    show(code) {
        const message = this.messages[code] || code;
        UI.showToast(message, 'error');
    },

    /**
     * 显示成功提示
     * @param {string} message - 成功消息
     */
    showSuccess(message) {
        UI.showToast(message, 'success');
    },

    /**
     * 处理 API 响应错误
     * @param {Response} response - fetch 响应对象
     * @returns {Promise<Object>}
     */
    async handleResponse(response) {
        if (!response) {
            this.show('network');
            return { success: false, message: this.getMessage('network') };
        }

        if (response.status === 401) {
            this.show('auth_expired');
            window.dispatchEvent(new CustomEvent('auth:expired'));
            return { success: false, message: this.getMessage('auth_expired') };
        }

        if (response.status === 404) {
            return { success: false, message: '请求的资源不存在' };
        }

        if (response.status >= 500) {
            this.show('server');
            return { success: false, message: this.getMessage('server') };
        }

        try {
            const data = await response.json();
            if (!data.success && data.message) {
                this.show(data.message);
            }
            return data;
        } catch (e) {
            this.show('server');
            return { success: false, message: this.getMessage('server') };
        }
    },

    /**
     * 处理网络异常
     * @param {Error} error - 错误对象
     */
    handleNetworkError(error) {
        console.error('网络错误:', error);
        
        if (error.name === 'AbortError') {
            this.show('timeout');
        } else if (!navigator.onLine) {
            this.show('network');
        } else {
            this.show('server');
        }
    },

    /**
     * 表单验证错误处理
     * @param {Object} errors - 验证错误对象
     */
    showValidationErrors(errors) {
        const firstError = Object.values(errors)[0];
        if (firstError) {
            this.show(firstError);
        }
    },

    /**
     * 确认对话框（使用自定义弹窗）
     * @param {string} message - 确认消息
     * @param {string} title - 弹窗标题
     * @returns {Promise<boolean>}
     */
    async confirm(message, title = '确认操作') {
        if (typeof showConfirmDialog === 'function') {
            return await showConfirmDialog(message || this.getMessage('delete_confirm'), title);
        }
        return Promise.resolve(false);
    }
};

// 全局错误监听
window.addEventListener('unhandledrejection', (event) => {
    console.error('未处理的Promise错误:', event.reason);
    Errors.show('server');
});

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Errors;
}
