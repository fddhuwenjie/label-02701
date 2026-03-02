/**
 * API 请求模块
 * 封装所有与后端的通信，包含错误处理和重试机制
 */
const API = {
    // API 基础地址：由 Flask 统一托管时使用同源（空字符串）
    baseUrl: '',
    token: null,
    timeout: 15000, // 请求超时时间（毫秒）
    maxRetries: 2,  // 最大重试次数

    // 设置 token
    setToken(token) {
        this.token = token;
        localStorage.setItem('token', token);
    },

    // 获取 token
    getToken() {
        if (!this.token) {
            this.token = localStorage.getItem('token');
        }
        return this.token;
    },

    // 清除 token
    clearToken() {
        this.token = null;
        localStorage.removeItem('token');
    },

    /**
     * 通用请求方法（带超时和重试）
     * @param {string} url - 请求路径
     * @param {Object} options - 请求选项
     * @param {number} retryCount - 当前重试次数
     * @returns {Promise<Response|null>}
     */
    async request(url, options = {}, retryCount = 0) {
        const headers = { 'Content-Type': 'application/json', ...options.headers };
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // 创建超时控制器
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
            const res = await fetch(`${this.baseUrl}${url}`, { 
                ...options, 
                headers,
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (res.status === 401) {
                this.clearToken();
                window.dispatchEvent(new CustomEvent('auth:expired'));
                return null;
            }
            
            return res;
        } catch (err) {
            clearTimeout(timeoutId);
            
            // 超时或网络错误时重试
            if (retryCount < this.maxRetries && (err.name === 'AbortError' || !navigator.onLine)) {
                console.warn(`请求失败，正在重试 (${retryCount + 1}/${this.maxRetries})...`);
                await this.delay(1000 * (retryCount + 1)); // 递增延迟
                return this.request(url, options, retryCount + 1);
            }
            
            console.error('API请求失败:', err);
            window.dispatchEvent(new CustomEvent('api:error', { detail: err }));
            return null;
        }
    },

    /**
     * 延迟函数
     * @param {number} ms - 毫秒数
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    // 登录
    async login(username, password) {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.timeout);
            
            const res = await fetch(`${this.baseUrl}/api/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            return res.json();
        } catch (err) {
            console.error('登录请求失败:', err);
            return { success: false, message: '网络错误，请检查后端服务是否启动' };
        }
    },

    // 学生相关
    async getStudents() {
        const res = await this.request('/api/students');
        return res ? res.json() : [];
    },

    async getStudent(studentId) {
        const res = await this.request(`/api/students/${studentId}`);
        return res ? res.json() : null;
    },

    async addStudent(data) {
        const res = await this.request('/api/students', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        return res ? res.json() : { success: false, message: '网络错误' };
    },

    async updateStudent(id, data) {
        const res = await this.request(`/api/students/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
        return res ? res.json() : { success: false, message: '网络错误' };
    },

    async deleteStudent(id) {
        const res = await this.request(`/api/students/${id}`, { method: 'DELETE' });
        return res ? res.json() : { success: false, message: '网络错误' };
    },

    // 统计相关
    async getStatistics() {
        const res = await this.request('/api/statistics');
        return res ? res.json() : null;
    },

    async getDistribution() {
        const res = await this.request('/api/statistics/distribution');
        return res ? res.json() : null;
    },

    async getRanking() {
        const res = await this.request('/api/statistics/ranking');
        return res ? res.json() : null;
    },

    // 导入导出
    async importCSV(file) {
        const formData = new FormData();
        formData.append('file', file);
        
        const token = this.getToken();
        try {
            const res = await fetch(`${this.baseUrl}/api/import`, {
                method: 'POST',
                headers: token ? { 'Authorization': `Bearer ${token}` } : {},
                body: formData
            });
            return res.json();
        } catch (err) {
            console.error('导入失败:', err);
            return { success: false, message: '文件上传失败，请重试' };
        }
    },

    getExportUrl() {
        return `${this.baseUrl}/api/export`;
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
}
