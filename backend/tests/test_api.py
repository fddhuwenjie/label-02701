"""
API 单元测试
运行: pytest tests/ -v
"""
import pytest
import json
from app import create_app
from config import TestingConfig
from database import db

@pytest.fixture
def app():
    """创建测试应用"""
    app = create_app(TestingConfig)
    with app.app_context():
        db.create_all()
        # 初始化测试用户
        from models import User
        from utils import hash_password
        if User.query.count() == 0:
            users = [
                User(username='admin', password=hash_password('admin123'), role='admin', name='管理员'),
                User(username='teacher', password=hash_password('teacher123'), role='teacher', name='张老师'),
                User(username='student', password=hash_password('student123'), role='student', name='李同学', student_id='2024001'),
            ]
            db.session.add_all(users)
            db.session.commit()
        yield app
        db.drop_all()

@pytest.fixture
def client(app):
    """创建测试客户端"""
    return app.test_client()

@pytest.fixture
def auth_token(client):
    """获取认证token"""
    response = client.post('/api/login', 
        data=json.dumps({'username': 'admin', 'password': 'admin123'}),
        content_type='application/json'
    )
    data = json.loads(response.data)
    return data.get('token')

class TestHealth:
    """健康检查测试"""
    
    def test_health_check(self, client):
        response = client.get('/api/health')
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['status'] == 'ok'

class TestAuth:
    """认证测试"""
    
    def test_login_success(self, client):
        response = client.post('/api/login',
            data=json.dumps({'username': 'admin', 'password': 'admin123'}),
            content_type='application/json'
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] == True
        assert 'token' in data
    
    def test_login_failure(self, client):
        response = client.post('/api/login',
            data=json.dumps({'username': 'admin', 'password': 'wrong'}),
            content_type='application/json'
        )
        assert response.status_code == 401
    
    def test_login_empty_username(self, client):
        response = client.post('/api/login',
            data=json.dumps({'username': '', 'password': 'admin123'}),
            content_type='application/json'
        )
        assert response.status_code == 400

class TestStudents:
    """学生管理测试"""
    
    def test_get_students_unauthorized(self, client):
        response = client.get('/api/students')
        assert response.status_code == 401
    
    def test_get_students(self, client, auth_token):
        response = client.get('/api/students',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert isinstance(data, list)
    
    def test_add_student(self, client, auth_token):
        response = client.post('/api/students',
            data=json.dumps({
                'student_id': '2024099',
                'name': '测试学生',
                'chinese': 80,
                'math': 85,
                'english': 90
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] == True
    
    def test_add_student_invalid_id(self, client, auth_token):
        response = client.post('/api/students',
            data=json.dumps({
                'student_id': 'ab',  # 太短
                'name': '测试学生',
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 400

class TestStatistics:
    """统计测试"""
    
    def test_get_statistics(self, client, auth_token):
        response = client.get('/api/statistics',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert 'total_students' in data
        assert 'avg_chinese' in data
    
    def test_get_distribution(self, client, auth_token):
        response = client.get('/api/statistics/distribution',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert 'chinese' in data
        assert 'math' in data
        assert 'english' in data
    
    def test_get_ranking(self, client, auth_token):
        response = client.get('/api/statistics/ranking',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert isinstance(data, list)


class TestStudentCRUD:
    """学生 CRUD 完整测试"""
    
    def test_update_student(self, client, auth_token):
        """测试更新学生"""
        # 先添加学生
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024100',
                'name': '更新测试',
                'chinese': 70,
                'math': 75,
                'english': 80
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        
        # 获取学生列表找到ID
        response = client.get('/api/students',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        students = json.loads(response.data)
        student = next((s for s in students if s['student_id'] == '2024100'), None)
        
        if student:
            # 更新学生
            response = client.put(f'/api/students/{student["id"]}',
                data=json.dumps({
                    'name': '更新后名字',
                    'chinese': 90,
                    'math': 95,
                    'english': 88
                }),
                content_type='application/json',
                headers={'Authorization': f'Bearer {auth_token}'}
            )
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] == True
    
    def test_delete_student(self, client, auth_token):
        """测试删除学生"""
        # 先添加学生
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024101',
                'name': '删除测试',
                'chinese': 60,
                'math': 65,
                'english': 70
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        
        # 获取学生列表找到ID
        response = client.get('/api/students',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        students = json.loads(response.data)
        student = next((s for s in students if s['student_id'] == '2024101'), None)
        
        if student:
            # 删除学生
            response = client.delete(f'/api/students/{student["id"]}',
                headers={'Authorization': f'Bearer {auth_token}'}
            )
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] == True
    
    def test_get_single_student(self, client, auth_token):
        """测试获取单个学生"""
        # 先添加学生
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024102',
                'name': '单个查询测试',
                'chinese': 85,
                'math': 90,
                'english': 88
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        
        # 通过学号查询
        response = client.get('/api/students/2024102',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['student_id'] == '2024102'
        assert data['name'] == '单个查询测试'
    
    def test_get_nonexistent_student(self, client, auth_token):
        """测试获取不存在的学生"""
        response = client.get('/api/students/9999999',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 404
    
    def test_add_duplicate_student(self, client, auth_token):
        """测试添加重复学号"""
        # 添加第一个学生
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024103',
                'name': '第一个',
                'chinese': 80,
                'math': 85,
                'english': 90
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        
        # 尝试添加相同学号
        response = client.post('/api/students',
            data=json.dumps({
                'student_id': '2024103',
                'name': '第二个',
                'chinese': 70,
                'math': 75,
                'english': 80
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 400


class TestRoleAuth:
    """角色权限测试"""
    
    def test_teacher_login(self, client):
        """测试教师登录"""
        response = client.post('/api/login',
            data=json.dumps({'username': 'teacher', 'password': 'teacher123'}),
            content_type='application/json'
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] == True
        assert data['user']['role'] == 'teacher'
    
    def test_student_login(self, client):
        """测试学生登录"""
        response = client.post('/api/login',
            data=json.dumps({'username': 'student', 'password': 'student123'}),
            content_type='application/json'
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] == True
        assert data['user']['role'] == 'student'


class TestExportImport:
    """导入导出测试"""
    
    def test_export_csv(self, client, auth_token):
        """测试导出CSV"""
        response = client.get('/api/export',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        assert response.status_code == 200
        assert 'text/csv' in response.content_type


class TestRBAC:
    """RBAC 权限控制测试"""
    
    @pytest.fixture
    def student_token(self, client):
        """获取学生token"""
        response = client.post('/api/login',
            data=json.dumps({'username': 'student', 'password': 'student123'}),
            content_type='application/json'
        )
        data = json.loads(response.data)
        return data.get('token')
    
    @pytest.fixture
    def teacher_token(self, client):
        """获取教师token"""
        response = client.post('/api/login',
            data=json.dumps({'username': 'teacher', 'password': 'teacher123'}),
            content_type='application/json'
        )
        data = json.loads(response.data)
        return data.get('token')
    
    def test_student_cannot_get_all_students(self, client, student_token):
        """学生不能获取所有学生列表"""
        response = client.get('/api/students',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
        data = json.loads(response.data)
        assert data['success'] == False
        assert '权限' in data['message']
    
    def test_student_cannot_add_student(self, client, student_token):
        """学生不能添加学生"""
        response = client.post('/api/students',
            data=json.dumps({
                'student_id': '2024200',
                'name': '非法添加',
                'chinese': 80,
                'math': 85,
                'english': 90
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
    
    def test_student_cannot_delete_student(self, client, student_token):
        """学生不能删除学生"""
        response = client.delete('/api/students/1',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
    
    def test_student_cannot_get_statistics(self, client, student_token):
        """学生不能获取统计信息"""
        response = client.get('/api/statistics',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
    
    def test_student_cannot_export(self, client, student_token):
        """学生不能导出数据"""
        response = client.get('/api/export',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
    
    def test_student_can_query_own_grade(self, client, student_token):
        """学生可以查询自己的成绩"""
        # 先添加该学生的成绩记录（使用admin）
        admin_response = client.post('/api/login',
            data=json.dumps({'username': 'admin', 'password': 'admin123'}),
            content_type='application/json'
        )
        admin_token = json.loads(admin_response.data).get('token')
        
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024001',
                'name': '李同学',
                'chinese': 85,
                'math': 90,
                'english': 88
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {admin_token}'}
        )
        
        # 学生查询自己的成绩
        response = client.get('/api/students/2024001',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['student_id'] == '2024001'
    
    def test_student_cannot_query_others_grade(self, client, student_token, auth_token):
        """学生不能查询他人成绩"""
        # 先添加另一个学生
        client.post('/api/students',
            data=json.dumps({
                'student_id': '2024002',
                'name': '其他同学',
                'chinese': 75,
                'math': 80,
                'english': 78
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {auth_token}'}
        )
        
        # 学生尝试查询他人成绩
        response = client.get('/api/students/2024002',
            headers={'Authorization': f'Bearer {student_token}'}
        )
        assert response.status_code == 403
        data = json.loads(response.data)
        assert '只能查询自己' in data['message']
    
    def test_teacher_can_get_all_students(self, client, teacher_token):
        """教师可以获取所有学生列表"""
        response = client.get('/api/students',
            headers={'Authorization': f'Bearer {teacher_token}'}
        )
        assert response.status_code == 200
    
    def test_teacher_can_add_student(self, client, teacher_token):
        """教师可以添加学生"""
        response = client.post('/api/students',
            data=json.dumps({
                'student_id': '2024201',
                'name': '教师添加',
                'chinese': 80,
                'math': 85,
                'english': 90
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {teacher_token}'}
        )
        assert response.status_code == 200
