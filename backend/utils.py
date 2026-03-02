import re
import logging
from datetime import datetime, timedelta, timezone
from functools import wraps
from flask import request, jsonify
import jwt
from werkzeug.security import generate_password_hash, check_password_hash
from config import Config

logger = logging.getLogger(__name__)

def hash_password(password: str) -> str:
    """密码哈希 - 使用随机盐值，符合安全最佳实践"""
    return generate_password_hash(password, method='pbkdf2:sha256', salt_length=16)

def verify_password(password: str, hashed: str) -> bool:
    """验证密码"""
    return check_password_hash(hashed, password)

def generate_token(username: str, role: str = None, student_id: str = None) -> str:
    """生成JWT token，包含角色和学号信息"""
    payload = {
        'sub': username,
        'role': role,
        'student_id': student_id,
        'iat': datetime.now(timezone.utc),
        'exp': datetime.now(timezone.utc) + timedelta(seconds=Config.TOKEN_EXPIRY)
    }
    return jwt.encode(payload, Config.SECRET_KEY, algorithm='HS256')

def verify_token(token: str) -> tuple:
    """验证JWT token，返回(是否有效, payload字典)"""
    try:
        payload = jwt.decode(token, Config.SECRET_KEY, algorithms=['HS256'])
        return True, {
            'username': payload.get('sub'),
            'role': payload.get('role'),
            'student_id': payload.get('student_id')
        }
    except jwt.ExpiredSignatureError:
        logger.warning("Token已过期")
        return False, None
    except jwt.InvalidTokenError as e:
        logger.error(f"Token验证失败: {e}")
        return False, None

def require_auth(f):
    """API认证装饰器"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization', '').replace('Bearer ', '')
        if not token:
            return jsonify({'success': False, 'message': '未提供认证token'}), 401
        
        valid, user_info = verify_token(token)
        if not valid:
            return jsonify({'success': False, 'message': 'token无效或已过期'}), 401
        
        request.current_user = user_info
        return f(*args, **kwargs)
    return decorated


def require_role(*allowed_roles):
    """角色权限装饰器，限制特定角色访问"""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            token = request.headers.get('Authorization', '').replace('Bearer ', '')
            if not token:
                return jsonify({'success': False, 'message': '未提供认证token'}), 401
            
            valid, user_info = verify_token(token)
            if not valid:
                return jsonify({'success': False, 'message': 'token无效或已过期'}), 401
            
            if user_info.get('role') not in allowed_roles:
                logger.warning(f"权限不足: {user_info.get('username')} 尝试访问需要 {allowed_roles} 角色的接口")
                return jsonify({'success': False, 'message': '权限不足'}), 403
            
            request.current_user = user_info
            return f(*args, **kwargs)
        return decorated
    return decorator


def validate_student_data(data: dict) -> tuple:
    """验证学生数据，返回(是否有效, 错误信息)"""
    if not data.get('student_id'):
        return False, '学号不能为空'
    if not re.match(r'^[A-Za-z0-9]{4,20}$', data['student_id']):
        return False, '学号格式无效(4-20位字母数字)'
    
    if not data.get('name'):
        return False, '姓名不能为空'
    if len(data['name']) > 50:
        return False, '姓名过长'
    
    # 复用成绩验证函数
    return validate_scores(data)

def validate_login_data(data: dict) -> tuple:
    """验证登录数据"""
    if not data.get('username'):
        return False, '用户名不能为空'
    if not data.get('password'):
        return False, '密码不能为空'
    if len(data['username']) > 50 or len(data['password']) > 100:
        return False, '输入过长'
    return True, None

def validate_password_strength(password: str) -> tuple:
    """验证密码强度"""
    if len(password) < 6:
        return False, '密码长度至少6位'
    if len(password) > 50:
        return False, '密码长度不能超过50位'
    return True, None

def validate_scores(data: dict) -> tuple:
    """验证成绩数据，返回(是否有效, 错误信息)"""
    subject_names = {'chinese': '语文', 'math': '数学', 'english': '英语'}
    for subject in ['chinese', 'math', 'english']:
        score = data.get(subject, 0)
        try:
            score = float(score)
            if score < 0 or score > 100:
                return False, f'{subject_names[subject]}成绩必须在0-100之间'
            # 验证分数是0.5的倍数
            if round(score * 2, 0) != score * 2:
                return False, f'{subject_names[subject]}成绩只能是0.5的倍数（如88.0, 88.5）'
        except (ValueError, TypeError):
            return False, f'{subject_names[subject]}成绩格式无效'
    return True, None
