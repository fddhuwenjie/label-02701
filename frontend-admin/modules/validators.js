/**
 * 表单验证模块
 */
const Validators = {
    // 验证学号
    studentId(value) {
        if (!value || !value.trim()) {
            return { valid: false, message: '学号不能为空' };
        }
        if (!/^[A-Za-z0-9]{4,20}$/.test(value)) {
            return { valid: false, message: '学号格式无效(4-20位字母数字)' };
        }
        return { valid: true };
    },

    // 验证姓名
    name(value) {
        if (!value || !value.trim()) {
            return { valid: false, message: '姓名不能为空' };
        }
        if (value.length > 50) {
            return { valid: false, message: '姓名过长' };
        }
        return { valid: true };
    },

    // 验证成绩
    score(value, subject = '成绩') {
        const num = parseFloat(value);
        if (isNaN(num)) {
            return { valid: false, message: `${subject}格式无效` };
        }
        if (num < 0 || num > 100) {
            return { valid: false, message: `${subject}必须在0-100之间` };
        }
        return { valid: true };
    },

    // 验证登录表单
    loginForm(username, password) {
        if (!username || !username.trim()) {
            return { valid: false, message: '用户名不能为空' };
        }
        if (!password) {
            return { valid: false, message: '密码不能为空' };
        }
        if (password.length < 6) {
            return { valid: false, message: '密码长度至少6位' };
        }
        return { valid: true };
    },

    // 验证学生表单
    studentForm(data) {
        const idResult = this.studentId(data.student_id);
        if (!idResult.valid) return idResult;

        const nameResult = this.name(data.name);
        if (!nameResult.valid) return nameResult;

        for (const [key, label] of [['chinese', '语文'], ['math', '数学'], ['english', '英语']]) {
            if (data[key] !== undefined && data[key] !== '') {
                const scoreResult = this.score(data[key], label);
                if (!scoreResult.valid) return scoreResult;
            }
        }

        return { valid: true };
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Validators;
}
