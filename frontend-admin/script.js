/**
 * 学生成绩管理系统 - 主应用入口
 * 
 * 模块依赖:
 * - api.js: API 请求封装
 * - ui.js: UI 工具函数
 * - validators.js: 表单验证
 * - auth.js: 认证管理
 * - students.js: 学生数据管理
 * - charts.js: 图表管理
 */

/**
 * 自定义确认对话框
 */
function showConfirmDialog(message, title = '确认操作') {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirmModal');
        const titleEl = document.getElementById('confirmTitle');
        const messageEl = document.getElementById('confirmMessage');
        const confirmBtn = document.getElementById('confirmBtn');
        
        titleEl.textContent = title;
        messageEl.textContent = message;
        
        modal.classList.add('show');
        
        const handleConfirm = () => {
            cleanup();
            resolve(true);
        };
        
        const handleCancel = () => {
            cleanup();
            resolve(false);
        };
        
        const cleanup = () => {
            modal.classList.remove('show');
            confirmBtn.removeEventListener('click', handleConfirm);
            document.getElementById('confirmModal').removeEventListener('click', handleOverlayClick);
        };
        
        const handleOverlayClick = (e) => {
            if (e.target === modal) {
                handleCancel();
            }
        };
        
        confirmBtn.addEventListener('click', handleConfirm);
        modal.addEventListener('click', handleOverlayClick);
    });
}

function closeConfirmModal() {
    document.getElementById('confirmModal').classList.remove('show');
}

/**
 * 主应用对象
 * 负责协调各模块，处理页面交互
 */
const App = {
    /**
     * 应用初始化入口
     */
    init() {
        this.bindEvents();
        this.checkAuth();
    },

    /**
     * 绑定全局事件监听器
     */
    bindEvents() {
        // 登录表单提交
        document.getElementById('loginForm')
            .addEventListener('submit', (e) => this.handleLogin(e));
        
        // 添加学生表单提交
        document.getElementById('addForm')
            .addEventListener('submit', (e) => this.handleAddStudent(e));
        
        // 编辑学生表单提交
        document.getElementById('editForm')
            .addEventListener('submit', (e) => this.handleEditStudent(e));
        
        // 搜索输入
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', 
                UI.debounce((e) => this.handleSearch(e), 300));
        }
        
        // 弹窗关闭事件
        document.getElementById('editModal')
            .addEventListener('click', (e) => {
                if (e.target.id === 'editModal') this.closeModal();
            });
        
        document.getElementById('addModal')
            .addEventListener('click', (e) => {
                if (e.target.id === 'addModal') this.closeAddModal();
            });
        
        // ESC 键关闭弹窗
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeAddModal();
            }
        });
        
        // 监听认证过期事件
        window.addEventListener('auth:expired', () => {
            UI.showToast('登录已过期，请重新登录', 'error');
            this.handleLogout();
        });
        
        // 监听 API 错误事件
        window.addEventListener('api:error', () => {
            UI.showToast('网络请求失败', 'error');
        });
    },

    /**
     * 检查登录状态
     */
    checkAuth() {
        if (Auth.init()) {
            this.showMainApp();
        }
    },

    /**
     * 处理登录表单提交
     * @param {Event} e - 表单提交事件
     */
    async handleLogin(e) {
        e.preventDefault();
        
        const btn = e.target.querySelector('button');
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        // 显示加载状态
        btn.disabled = true;
        btn.innerHTML = '<span class="loading"></span> 登录中...';

        // 执行登录
        const result = await Auth.login(username, password);
        
        if (result.success) {
            UI.showToast(`欢迎回来，${result.user.name}`, 'success');
            this.showMainApp();
        } else {
            UI.showToast(result.message, 'error');
        }

        // 恢复按钮状态
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> 登 录';
    },

    /**
     * 显示主应用界面
     */
    showMainApp() {
        // 切换页面显示
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';

        // 更新用户信息显示
        const user = Auth.getUser();
        document.getElementById('userName').textContent = user.name;
        document.getElementById('userAvatar').textContent = user.name.charAt(0);
        document.getElementById('userRole').textContent = Auth.getRoleDisplayName();

        // 根据角色配置菜单可见性
        this.configureMenuByRole();
        
        // 初始化导航
        this.initNavigation();
        
        // 加载数据
        this.loadAllData();
    },

    /**
     * 根据用户角色配置菜单显示
     */
    configureMenuByRole() {
        const user = Auth.getUser();
        
        // 配置导航菜单
        document.querySelectorAll('.nav-item').forEach(item => {
            const roles = item.dataset.role;
            if (roles) {
                item.style.display = roles.includes(user.role) ? 'flex' : 'none';
            }
        });

        // 学生角色隐藏添加按钮
        if (user.role === 'student') {
            const addBtn = document.querySelector('.top-actions .btn-primary');
            if (addBtn) addBtn.style.display = 'none';
        }
    },

    /**
     * 初始化导航菜单
     */
    initNavigation() {
        const self = this;
        document.querySelectorAll('.nav-item').forEach(item => {
            // 移除旧的事件监听器（防止重复绑定）
            item.removeEventListener('click', item._clickHandler);
            
            // 创建新的事件处理函数
            item._clickHandler = function(e) {
                e.preventDefault();
                const page = this.dataset.page;
                if (!page) return;

                console.log('Navigation clicked:', page);

                // 更新导航状态
                document.querySelectorAll('.nav-item')
                    .forEach(i => i.classList.remove('active'));
                this.classList.add('active');

                // 切换页面
                document.querySelectorAll('.page')
                    .forEach(p => p.classList.remove('active'));
                
                const targetPage = document.getElementById('page-' + page);
                if (targetPage) {
                    targetPage.classList.add('active');
                    console.log('Page switched to:', page);
                } else {
                    console.error('Page not found:', 'page-' + page);
                }

                // 移动端关闭侧边栏
                const sidebar = document.querySelector('.sidebar');
                const overlay = document.querySelector('.sidebar-overlay');
                if (sidebar && sidebar.classList.contains('open')) {
                    sidebar.classList.remove('open');
                    overlay.classList.remove('active');
                    document.body.style.overflow = '';
                }

                // 特定页面的数据加载
                if (page === 'report') self.loadReportData();
                if (page === 'students') self.loadStudents();
            };
            
            item.addEventListener('click', item._clickHandler);
        });
    },

    /**
     * 处理登出
     */
    handleLogout() {
        Auth.logout();
        Charts.destroyAll();
        
        document.getElementById('loginPage').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
    },

    /**
     * 加载所有数据
     */
    async loadAllData() {
        await Promise.all([
            this.loadStatistics(),
            this.loadStudents(),
            this.loadDistribution(),
            this.loadRanking()
        ]);

        // 学生角色加载个人成绩
        if (Auth.hasRole('student')) {
            this.loadMyGrade();
        }
    },

    /**
     * 刷新所有数据
     */
    refreshAllData() {
        this.loadStudents();
        this.loadStatistics();
        this.loadDistribution();
        this.loadRanking();
    },

    /**
     * 加载学生列表
     */
    async loadStudents() {
        await Students.load();
        const canEdit = !Auth.hasRole('student');
        Students.render(Students.allStudents, canEdit, 'App.openEditModal', 'App.deleteStudent');
    },

    /**
     * 处理搜索
     * @param {Event} e - 输入事件
     */
    handleSearch(e) {
        const filtered = Students.search(e.target.value);
        const canEdit = !Auth.hasRole('student');
        Students.render(filtered, canEdit, 'App.openEditModal', 'App.deleteStudent');
    },

    /**
     * 处理添加学生
     * @param {Event} e - 表单提交事件
     */
    async handleAddStudent(e) {
        e.preventDefault();

        const data = {
            student_id: document.getElementById('studentId').value.trim(),
            name: document.getElementById('name').value.trim(),
            chinese: parseFloat(document.getElementById('chinese').value) || 0,
            math: parseFloat(document.getElementById('math').value) || 0,
            english: parseFloat(document.getElementById('english').value) || 0
        };

        const result = await Students.add(data);
        
        if (result.success) {
            UI.showToast('添加成功', 'success');
            e.target.reset();
            this.closeAddModal();
            this.refreshAllData();
        } else {
            UI.showToast(result.message, 'error');
        }
    },

    /**
     * 打开添加学生弹窗
     */
    openAddModal() {
        document.getElementById('addForm').reset();
        document.getElementById('addModal').style.display = 'flex';
        document.getElementById('studentId').focus();
    },

    /**
     * 关闭添加学生弹窗
     */
    closeAddModal() {
        document.getElementById('addModal').style.display = 'none';
    },

    /**
     * 打开编辑弹窗
     * @param {number} id - 学生 ID
     * @param {string} name - 姓名
     * @param {number} chinese - 语文成绩
     * @param {number} math - 数学成绩
     * @param {number} english - 英语成绩
     */
    openEditModal(id, name, chinese, math, english) {
        document.getElementById('editId').value = id;
        document.getElementById('editName').value = name;
        document.getElementById('editChinese').value = chinese;
        document.getElementById('editMath').value = math;
        document.getElementById('editEnglish').value = english;
        document.getElementById('editModal').style.display = 'flex';
        
        // 聚焦到姓名输入框
        document.getElementById('editName').focus();
    },

    /**
     * 关闭编辑弹窗
     */
    closeModal() {
        document.getElementById('editModal').style.display = 'none';
    },

    /**
     * 处理编辑学生
     * @param {Event} e - 表单提交事件
     */
    async handleEditStudent(e) {
        e.preventDefault();

        const id = document.getElementById('editId').value;
        const data = {
            name: document.getElementById('editName').value.trim(),
            chinese: parseFloat(document.getElementById('editChinese').value) || 0,
            math: parseFloat(document.getElementById('editMath').value) || 0,
            english: parseFloat(document.getElementById('editEnglish').value) || 0
        };

        const result = await Students.update(id, data);
        
        if (result.success) {
            UI.showToast('更新成功', 'success');
            this.closeModal();
            this.refreshAllData();
        } else {
            UI.showToast(result.message, 'error');
        }
    },

    /**
     * 删除学生
     * @param {number} id - 学生 ID
     */
    async deleteStudent(id) {
        // 使用自定义确认对话框
        const confirmed = await showConfirmDialog('确定删除该学生？此操作不可恢复。', '确认删除');
        if (!confirmed) return;

        const result = await Students.delete(id);
        
        if (result.success) {
            UI.showToast('删除成功', 'success');
            this.refreshAllData();
        }
    },

    /**
     * 加载统计数据
     */
    async loadStatistics() {
        const stats = await API.getStatistics();
        if (stats) {
            UI.animateNumber('totalStudents', stats.total_students);
            UI.animateNumber('avgChinese', stats.avg_chinese);
            UI.animateNumber('avgMath', stats.avg_math);
            UI.animateNumber('avgEnglish', stats.avg_english);
        }
    },

    /**
     * 加载分布图表
     */
    async loadDistribution() {
        const data = await API.getDistribution();
        if (data) {
            Charts.createDistributionChart('distributionChart', data);
        }
    },

    /**
     * 加载排行榜
     */
    async loadRanking() {
        const ranking = await API.getRanking();
        if (ranking) {
            Students.renderRanking(ranking);
        }
    },

    /**
     * 加载报表页数据
     */
    async loadReportData() {
        const stats = await API.getStatistics();
        if (!stats) return;

        // 更新统计卡片
        document.getElementById('rptMaxChinese').textContent = stats.max_chinese;
        document.getElementById('rptMaxMath').textContent = stats.max_math;
        document.getElementById('rptMaxEnglish').textContent = stats.max_english;
        document.getElementById('rptTotal').textContent = stats.total_students;

        // 创建图表
        Charts.createAvgChart('avgChart', stats);
        Charts.createMinMaxChart('minMaxChart', stats);

        // 加载分布数据并创建折线图
        const distData = await API.getDistribution();
        if (distData) {
            Charts.createSegmentChart('segmentChart', distData);
        }
    },

    /**
     * 加载个人成绩（学生角色）
     */
    async loadMyGrade() {
        const user = Auth.getUser();
        if (!user || !user.student_id) return;

        const data = await API.getStudent(user.student_id);
        
        if (!data || data.error) {
            document.getElementById('myGradeCard').innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📭</div>
                    <div class="empty-text">未找到成绩记录</div>
                </div>`;
            return;
        }

        // 更新个人成绩显示
        document.getElementById('myName').textContent = data.name;
        document.getElementById('myStudentId').textContent = '学号：' + data.student_id;
        document.getElementById('myAvatar').textContent = data.name.charAt(0);
        document.getElementById('myChinese').textContent = data.chinese;
        document.getElementById('myMath').textContent = data.math;
        document.getElementById('myEnglish').textContent = data.english;
        document.getElementById('myTotal').textContent = data.total;
        document.getElementById('myAverage').textContent = data.average;
    }
};

// ========== 全局函数（供 HTML onclick 调用）==========

/**
 * 登出
 */
function logout() {
    App.handleLogout();
}

/**
 * 关闭编辑弹窗
 */
function closeModal() {
    App.closeModal();
}

/**
 * 打开添加学生弹窗
 */
function openAddModal() {
    App.openAddModal();
}

/**
 * 关闭添加学生弹窗
 */
function closeAddModal() {
    App.closeAddModal();
}

/**
 * 导出数据
 */
async function exportData() {
    try {
        const token = API.getToken();
        const response = await fetch(API.getExportUrl(), {
            headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        
        if (!response.ok) {
            UI.showToast('导出失败，请重新登录', 'error');
            return;
        }
        
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'students.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        UI.showToast('导出成功', 'success');
    } catch (err) {
        console.error('导出失败:', err);
        UI.showToast('导出失败', 'error');
    }
}

/**
 * 导入数据
 */
async function importData() {
    const fileInput = document.getElementById('importFile');
    const file = fileInput.files[0];
    
    if (!file) return;
    
    // 校验文件扩展名
    if (!file.name.endsWith('.csv')) {
        UI.showToast('请选择CSV文件', 'error');
        fileInput.value = '';
        return;
    }
    
    // 校验文件大小（最大 5MB）
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
        UI.showToast('文件大小不能超过5MB', 'error');
        fileInput.value = '';
        return;
    }
    
    // 校验文件内容格式
    try {
        const validationResult = await validateCSVFile(file);
        if (!validationResult.valid) {
            UI.showToast(validationResult.message, 'error');
            fileInput.value = '';
            return;
        }
    } catch (e) {
        UI.showToast('文件读取失败，请重试', 'error');
        fileInput.value = '';
        return;
    }
    
    const result = await API.importCSV(file);
    
    if (result.success) {
        UI.showToast(result.message, 'success');
        App.refreshAllData();
    } else {
        UI.showToast(result.message, 'error');
    }
    
    fileInput.value = '';
}

/**
 * 校验 CSV 文件内容
 */
async function validateCSVFile(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const content = e.target.result;
            const lines = content.split(/\r?\n/).filter(line => line.trim());
            
            // 校验文件不为空
            if (lines.length === 0) {
                resolve({ valid: false, message: 'CSV文件内容为空' });
                return;
            }
            
            // 校验表头
            const header = lines[0].toLowerCase();
            const requiredFields = ['学号', '姓名'];
            const alternateFields = ['student_id', 'name'];
            
            const hasChineseHeader = requiredFields.some(f => header.includes(f));
            const hasEnglishHeader = alternateFields.some(f => header.includes(f));
            
            if (!hasChineseHeader && !hasEnglishHeader) {
                resolve({ 
                    valid: false, 
                    message: 'CSV格式错误：表头必须包含"学号"和"姓名"（或student_id和name）' 
                });
                return;
            }
            
            // 校验至少有一行数据
            if (lines.length < 2) {
                resolve({ valid: false, message: 'CSV文件没有数据行' });
                return;
            }
            
            // 校验数据行数量（最多 1000 条）
            if (lines.length > 1001) {
                resolve({ valid: false, message: '单次导入数据不能超过1000条' });
                return;
            }
            
            resolve({ valid: true, message: '' });
        };
        
        reader.onerror = function() {
            resolve({ valid: false, message: '文件读取失败' });
        };
        
        reader.readAsText(file);
    });
}

/**
 * 切换侧边栏（移动端）
 */
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
    
    // 防止背景滚动
    document.body.style.overflow = sidebar.classList.contains('open') ? 'hidden' : '';
}

/**
 * 加载学生列表（供刷新按钮调用）
 */
function loadStudents() {
    App.loadStudents();
}

// ========== 应用启动 ==========
document.addEventListener('DOMContentLoaded', () => App.init());
