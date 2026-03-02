/**
 * 学生管理模块
 * 处理学生数据的增删改查和渲染
 */
const Students = {
    // 所有学生数据缓存
    allStudents: [],

    /**
     * 加载学生列表
     * @returns {Promise<Array>}
     */
    async load() {
        this.allStudents = await API.getStudents();
        return this.allStudents;
    },

    /**
     * 搜索学生
     * @param {string} keyword - 搜索关键词
     * @returns {Array} 过滤后的学生列表
     */
    search(keyword) {
        if (!keyword) return this.allStudents;
        
        const lowerKeyword = keyword.toLowerCase();
        return this.allStudents.filter(s =>
            s.name.toLowerCase().includes(lowerKeyword) ||
            s.student_id.toLowerCase().includes(lowerKeyword)
        );
    },

    /**
     * 添加学生
     * @param {Object} data - 学生数据
     * @returns {Promise<Object>} 操作结果
     */
    async add(data) {
        // 验证数据
        const validation = Validators.studentForm(data);
        if (!validation.valid) {
            return { success: false, message: validation.message };
        }

        const result = await API.addStudent(data);
        if (result && result.success) {
            await this.load(); // 刷新列表
        }
        return result || { success: false, message: '添加失败' };
    },

    /**
     * 更新学生
     * @param {number} id - 学生 ID
     * @param {Object} data - 更新数据
     * @returns {Promise<Object>} 操作结果
     */
    async update(id, data) {
        if (!data.name || !data.name.trim()) {
            return { success: false, message: '姓名不能为空' };
        }

        const result = await API.updateStudent(id, data);
        if (result && result.success) {
            await this.load(); // 刷新列表
        }
        return result || { success: false, message: '更新失败' };
    },

    /**
     * 删除学生
     * @param {number} id - 学生 ID
     * @returns {Promise<Object>} 操作结果
     */
    async delete(id) {
        const result = await API.deleteStudent(id);
        if (result && result.success) {
            await this.load(); // 刷新列表
        }
        return result || { success: false, message: '删除失败' };
    },

    /**
     * 渲染学生列表到表格
     * @param {Array} students - 学生数组
     * @param {boolean} canEdit - 是否可编辑
     * @param {Function} onEdit - 编辑回调
     * @param {Function} onDelete - 删除回调
     */
    render(students, canEdit, onEdit, onDelete) {
        const tbody = document.getElementById('studentList');
        if (!tbody) return;

        // 空状态
        if (!students || students.length === 0) {
            tbody.innerHTML = `
                <tr><td colspan="7">
                    <div class="empty-state">
                        <div class="empty-icon"><i class="fas fa-inbox"></i></div>
                        <div class="empty-text">暂无数据</div>
                    </div>
                </td></tr>`;
            return;
        }

        // 渲染列表
        tbody.innerHTML = students.map((s, i) => `
            <tr class="fade-in" style="animation-delay: ${i * 0.05}s">
                <td>
                    <div class="student-info">
                        <div class="student-avatar" style="background:${UI.getAvatarColor(i)}">
                            ${s.name.charAt(0)}
                        </div>
                        <div>
                            <div class="student-name">${UI.escapeHtml(s.name)}</div>
                            <div class="student-id">${UI.escapeHtml(s.student_id)}</div>
                        </div>
                    </div>
                </td>
                <td><span class="score-badge ${UI.getScoreClass(s.chinese)}">${s.chinese}</span></td>
                <td><span class="score-badge ${UI.getScoreClass(s.math)}">${s.math}</span></td>
                <td><span class="score-badge ${UI.getScoreClass(s.english)}">${s.english}</span></td>
                <td><span class="total-score">${s.total}</span></td>
                <td><span class="avg-score">${s.average}</span></td>
                <td>
                    ${canEdit ? `
                    <div class="action-btns">
                        <button class="btn btn-secondary btn-icon" 
                            onclick="${onEdit}(${s.id},'${UI.escapeHtml(s.name)}',${s.chinese},${s.math},${s.english})"
                            aria-label="编辑学生 ${UI.escapeHtml(s.name)}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-icon" 
                            onclick="${onDelete}(${s.id})"
                            aria-label="删除学生 ${UI.escapeHtml(s.name)}">
                            <i class="fas fa-trash-alt"></i>
                        </button>
                    </div>` : '-'}
                </td>
            </tr>
        `).join('');
    },

    /**
     * 渲染排行榜
     * @param {Array} ranking - 排名数据
     */
    renderRanking(ranking) {
        const container = document.getElementById('rankingList');
        if (!container || !ranking) return;

        container.innerHTML = ranking.map((s, i) => `
            <div class="ranking-item fade-in" style="animation-delay: ${i * 0.1}s">
                <span class="rank-num ${i < 3 ? 'top' : ''}">${s.rank}</span>
                <span class="rank-name">${UI.escapeHtml(s.name)}</span>
                <span class="rank-score">${s.total}分</span>
            </div>
        `).join('');
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Students;
}
