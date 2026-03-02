"""
工具函数单元测试
"""
import pytest
from utils import (
    hash_password, verify_password,
    generate_token, verify_token,
    validate_student_data, validate_login_data,
    validate_password_strength
)

class TestPassword:
    """密码相关测试"""
    
    def test_hash_password(self):
        hashed = hash_password('test123')
        assert hashed is not None
        assert len(hashed) > 0
        assert hashed != 'test123'
    
    def test_verify_password_correct(self):
        hashed = hash_password('test123')
        assert verify_password('test123', hashed) == True
    
    def test_verify_password_wrong(self):
        hashed = hash_password('test123')
        assert verify_password('wrong', hashed) == False
    
    def test_password_strength_short(self):
        valid, msg = validate_password_strength('12345')
        assert valid == False
        assert '6位' in msg
    
    def test_password_strength_valid(self):
        valid, msg = validate_password_strength('test123')
        assert valid == True

class TestToken:
    """Token 相关测试"""
    
    def test_generate_token(self):
        token = generate_token('admin', 'admin', None)
        assert token is not None
        assert len(token) > 0
    
    def test_verify_token_valid(self):
        token = generate_token('admin', 'admin', None)
        valid, user_info = verify_token(token)
        assert valid == True
        assert user_info['username'] == 'admin'
        assert user_info['role'] == 'admin'
    
    def test_verify_token_with_student_id(self):
        token = generate_token('student', 'student', '2024001')
        valid, user_info = verify_token(token)
        assert valid == True
        assert user_info['username'] == 'student'
        assert user_info['role'] == 'student'
        assert user_info['student_id'] == '2024001'
    
    def test_verify_token_invalid(self):
        valid, user_info = verify_token('invalid.token.here')
        assert valid == False

class TestValidation:
    """验证函数测试"""
    
    def test_validate_student_data_valid(self):
        data = {
            'student_id': '2024001',
            'name': '张三',
            'chinese': 80,
            'math': 85,
            'english': 90
        }
        valid, error = validate_student_data(data)
        assert valid == True
    
    def test_validate_student_data_empty_id(self):
        data = {'student_id': '', 'name': '张三'}
        valid, error = validate_student_data(data)
        assert valid == False
        assert '学号' in error
    
    def test_validate_student_data_invalid_id(self):
        data = {'student_id': 'ab', 'name': '张三'}
        valid, error = validate_student_data(data)
        assert valid == False
    
    def test_validate_student_data_invalid_score(self):
        data = {
            'student_id': '2024001',
            'name': '张三',
            'chinese': 150  # 超过100
        }
        valid, error = validate_student_data(data)
        assert valid == False
        assert '0-100' in error
    
    def test_validate_student_data_negative_score(self):
        """测试负分数"""
        data = {
            'student_id': '2024001',
            'name': '张三',
            'chinese': -10
        }
        valid, error = validate_student_data(data)
        assert valid == False
        assert '0-100' in error
    
    def test_validate_student_data_empty_name(self):
        """测试空姓名"""
        data = {'student_id': '2024001', 'name': ''}
        valid, error = validate_student_data(data)
        assert valid == False
        assert '姓名' in error
    
    def test_validate_student_data_long_name(self):
        """测试过长姓名"""
        data = {'student_id': '2024001', 'name': 'A' * 60}
        valid, error = validate_student_data(data)
        assert valid == False
        assert '姓名' in error or '过长' in error
    
    def test_validate_login_data_valid(self):
        data = {'username': 'admin', 'password': 'admin123'}
        valid, error = validate_login_data(data)
        assert valid == True
    
    def test_validate_login_data_empty(self):
        data = {'username': '', 'password': ''}
        valid, error = validate_login_data(data)
        assert valid == False
    
    def test_validate_login_data_missing_password(self):
        """测试缺少密码"""
        data = {'username': 'admin'}
        valid, error = validate_login_data(data)
        assert valid == False


class TestPasswordEdgeCases:
    """密码边界测试"""
    
    def test_hash_empty_password(self):
        """测试空密码哈希"""
        hashed = hash_password('')
        assert hashed is not None
    
    def test_hash_long_password(self):
        """测试长密码"""
        long_pwd = 'a' * 100
        hashed = hash_password(long_pwd)
        assert verify_password(long_pwd, hashed) == True
    
    def test_hash_special_chars(self):
        """测试特殊字符密码"""
        special_pwd = '!@#$%^&*()_+-=[]{}|;:,.<>?'
        hashed = hash_password(special_pwd)
        assert verify_password(special_pwd, hashed) == True
    
    def test_hash_unicode_password(self):
        """测试中文密码"""
        unicode_pwd = '密码测试123'
        hashed = hash_password(unicode_pwd)
        assert verify_password(unicode_pwd, hashed) == True


class TestTokenEdgeCases:
    """Token 边界测试"""
    
    def test_verify_empty_token(self):
        """测试空 token"""
        valid, user_info = verify_token('')
        assert valid == False
    
    def test_verify_malformed_token(self):
        """测试格式错误的 token"""
        valid, user_info = verify_token('no-colon-here')
        assert valid == False
    
    def test_token_different_users(self):
        """测试不同用户的 token"""
        token1 = generate_token('user1', 'admin', None)
        token2 = generate_token('user2', 'teacher', None)
        
        valid1, info1 = verify_token(token1)
        valid2, info2 = verify_token(token2)
        
        assert valid1 == True
        assert valid2 == True
        assert info1['username'] == 'user1'
        assert info2['username'] == 'user2'
        assert info1['role'] == 'admin'
        assert info2['role'] == 'teacher'


class TestRBAC:
    """角色权限测试"""
    
    def test_token_contains_role(self):
        """测试 token 包含角色信息"""
        token = generate_token('admin', 'admin', None)
        valid, user_info = verify_token(token)
        assert valid == True
        assert 'role' in user_info
        assert user_info['role'] == 'admin'
    
    def test_token_contains_student_id(self):
        """测试学生 token 包含学号"""
        token = generate_token('student', 'student', '2024001')
        valid, user_info = verify_token(token)
        assert valid == True
        assert user_info['student_id'] == '2024001'
    
    def test_teacher_token(self):
        """测试教师 token"""
        token = generate_token('teacher', 'teacher', None)
        valid, user_info = verify_token(token)
        assert valid == True
        assert user_info['role'] == 'teacher'
        assert user_info['student_id'] is None
