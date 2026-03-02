// 学生成绩查询系统
// API 基础路径：由 Flask 统一托管，使用同源
const API_URL = window.location.origin;

// 当前登录状态
let currentToken = null;
let currentUser = null;

// 页面加载时检查登录状态
document.addEventListener('DOMContentLoaded', () => {
    const savedToken = sessionStorage.getItem('token');
    const savedUser = sessionStorage.getItem('user');
    
    if (savedToken && savedUser) {
        currentToken = savedToken;
        currentUser = JSON.parse(savedUser);
        loadMyGrades();
    }
});

// 登录表单提交
document.getElementById('queryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    
    if (!username || !password) {
        showToast('请输入用户名和密码', 'error');
        return;
    }
    
    try {
        // 1. 使用用户输入的用户名和密码登录
        const res = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        
        if (!data.success) {
            showToast(data.message || '登录失败', 'error');
            return;
        }
        
        // 2. 验证是学生角色
        if (data.user.role !== 'student') {
            showToast('此入口仅供学生使用', 'error');
            return;
        }

        // 3. 验证账号已绑定学号
        if (!data.user.student_id) {
            showToast('账号未绑定学号，请联系管理员', 'error');
            return;
        }
        
        // 4. 保存登录状态（使用服务器返回的用户信息）
        currentToken = data.token;
        currentUser = data.user;
        sessionStorage.setItem('token', currentToken);
        sessionStorage.setItem('user', JSON.stringify(currentUser));
        
        // 5. 使用服务器返回的 student_id 加载成绩
        loadMyGrades();
        
    } catch (err) {
        console.error('登录失败:', err);
        showToast('登录失败，请检查网络', 'error');
    }
});

// 加载当前学生的成绩
async function loadMyGrades() {
    if (!currentUser || !currentUser.student_id) {
        showToast('账号未绑定学号，请联系管理员', 'error');
        logout();
        return;
    }
    
    try {
        // 使用服务器返回的 student_id 调用接口
        const res = await fetch(`${API_URL}/api/students/${currentUser.student_id}`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const data = await res.json();
        
        if (!res.ok) {
            if (res.status === 403) {
                showToast('权限验证失败', 'error');
                logout();
                return;
            }
            showToast(data.message || '获取成绩失败', 'error');
            return;
        }
        
        // 显示成绩
        document.getElementById('studentName').textContent = data.name;
        document.getElementById('studentIdDisplay').innerHTML = '<i class="fas fa-id-card"></i> 学号：' + data.student_id;
        document.getElementById('chinese').textContent = data.chinese;
        document.getElementById('math').textContent = data.math;
        document.getElementById('english').textContent = data.english;
        document.getElementById('total').textContent = data.total;
        document.getElementById('average').textContent = data.average;
        
        // 设置成绩进度条
        setTimeout(() => {
            document.getElementById('chineseFill').style.width = data.chinese + '%';
            document.getElementById('mathFill').style.width = data.math + '%';
            document.getElementById('englishFill').style.width = data.english + '%';
        }, 100);
        
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('gradePage').style.display = 'block';
        
    } catch (err) {
        console.error('获取成绩失败:', err);
        showToast('获取成绩失败，请重新登录', 'error');
        logout();
    }
}

// 退出登录
function logout() {
    currentToken = null;
    currentUser = null;
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    goBack();
}

// 返回登录页
function goBack() {
    document.getElementById('gradePage').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

// 显示提示消息
function showToast(message, type) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    const icon = type === 'success' ? '<i class="fas fa-check-circle"></i>' : '<i class="fas fa-exclamation-circle"></i>';
    toast.innerHTML = icon + '<span>' + message + '</span>';
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
