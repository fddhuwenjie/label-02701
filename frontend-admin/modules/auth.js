/**
 * 认证模块
 * 处理用户登录、登出和会话管理
 */
const Auth = {
    // 当前用户信息
    currentUser: null,

    /**
     * 初始化认证状态
     * 从 localStorage 恢复登录状态
     * @returns {boolean} 是否已登录
     */
    init() {
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('token');
        
        if (savedUser && savedToken) {
            this.currentUser = JSON.parse(savedUser);
            API.setToken(savedToken);
            return true;
        }
        return false;
    },

    /**
     * 用户登录
     * @param {string} username - 用户名
     * @param {string} password - 密码
     * @returns {Promise<Object>} 登录结果
     */
    async login(username, password) {
        // 验证输入
        const validation = Validators.loginForm(username, password);
        if (!validation.valid) {
            return { success: false, message: validation.message };
        }

        try {
            const data = await API.login(username, password);
            
            if (data.success) {
                this.currentUser = data.user;
                API.setToken(data.token);
                localStorage.setItem('user', JSON.stringify(this.currentUser));
                return { success: true, user: this.currentUser };
            }
            
            return { success: false, message: data.message || '登录失败' };
        } catch (err) {
            console.error('登录错误:', err);
            return { success: false, message: '网络错误，请检查后端服务' };
        }
    },

    /**
     * 用户登出
     */
    logout() {
        this.currentUser = null;
        API.clearToken();
        localStorage.removeItem('user');
        localStorage.removeItem('token');
    },

    /**
     * 检查是否已登录
     * @returns {boolean}
     */
    isLoggedIn() {
        return this.currentUser !== null && API.getToken() !== null;
    },

    /**
     * 获取当前用户
     * @returns {Object|null}
     */
    getUser() {
        return this.currentUser;
    },

    /**
     * 检查用户是否有指定角色
     * @param {string|string[]} roles - 角色或角色数组
     * @returns {boolean}
     */
    hasRole(roles) {
        if (!this.currentUser) return false;
        
        if (Array.isArray(roles)) {
            return roles.includes(this.currentUser.role);
        }
        return this.currentUser.role === roles;
    },

    /**
     * 获取用户角色显示名称
     * @returns {string}
     */
    getRoleDisplayName() {
        if (!this.currentUser) return '';
        
        const roleNames = {
            'admin': '管理员',
            'teacher': '教师',
            'student': '学生'
        };
        return roleNames[this.currentUser.role] || this.currentUser.role;
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Auth;
}
