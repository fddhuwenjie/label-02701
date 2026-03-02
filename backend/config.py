"""
配置管理模块
支持 SQLite / MySQL / PostgreSQL
"""
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    """基础配置"""
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    TOKEN_EXPIRY = 3600 * 24  # 24小时
    LOG_LEVEL = os.environ.get('LOG_LEVEL', 'INFO')
    LOG_FILE = os.environ.get('LOG_FILE', 'app.log')
    
    # CORS 跨域配置
    # - 开发环境默认允许所有来源 (*) 方便本地调试
    # - 生产环境必须设置具体域名，多个域名用逗号分隔
    # - 示例: CORS_ORIGINS="https://example.com,https://admin.example.com"
    # - 安全警告: 生产环境使用 * 会导致 CSRF 等安全风险
    CORS_ORIGINS = os.environ.get('CORS_ORIGINS', '*')
    
    # 数据库配置
    DB_TYPE = os.environ.get('DB_TYPE', 'sqlite')  # sqlite / mysql / postgresql
    
    # SQLite - 确保路径为绝对路径
    _db_path = os.environ.get('DB_PATH', 'data/students.db')
    if not os.path.isabs(_db_path):
        _db_path = os.path.join(os.path.dirname(__file__), _db_path)
    SQLITE_PATH = _db_path
    
    # MySQL
    MYSQL_HOST = os.environ.get('MYSQL_HOST', 'localhost')
    MYSQL_PORT = os.environ.get('MYSQL_PORT', '3306')
    MYSQL_USER = os.environ.get('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.environ.get('MYSQL_PASSWORD', '')
    MYSQL_DATABASE = os.environ.get('MYSQL_DATABASE', 'student_grade')
    
    # PostgreSQL
    PG_HOST = os.environ.get('PG_HOST', 'localhost')
    PG_PORT = os.environ.get('PG_PORT', '5432')
    PG_USER = os.environ.get('PG_USER', 'postgres')
    PG_PASSWORD = os.environ.get('PG_PASSWORD', '')
    PG_DATABASE = os.environ.get('PG_DATABASE', 'student_grade')
    
    @classmethod
    def get_database_uri(cls):
        """获取数据库连接URI"""
        if cls.DB_TYPE == 'mysql':
            return f"mysql+pymysql://{cls.MYSQL_USER}:{cls.MYSQL_PASSWORD}@{cls.MYSQL_HOST}:{cls.MYSQL_PORT}/{cls.MYSQL_DATABASE}"
        elif cls.DB_TYPE == 'postgresql':
            return f"postgresql://{cls.PG_USER}:{cls.PG_PASSWORD}@{cls.PG_HOST}:{cls.PG_PORT}/{cls.PG_DATABASE}"
        else:
            os.makedirs(os.path.dirname(cls.SQLITE_PATH), exist_ok=True)
            return f"sqlite:///{cls.SQLITE_PATH}"

class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True
    LOG_LEVEL = 'DEBUG'

class ProductionConfig(Config):
    """
    生产环境配置
    
    部署前请确保:
    1. 设置 SECRET_KEY 环境变量为安全的随机字符串
    2. 设置 CORS_ORIGINS 为实际的前端域名
    3. 使用 HTTPS 部署
    """
    DEBUG = False
    LOG_LEVEL = 'WARNING'
    # 生产环境默认限制CORS，部署时必须配置实际前端域名
    # 不要在生产环境使用 * ，这会带来严重的安全隐患
    CORS_ORIGINS = os.environ.get('CORS_ORIGINS', 'https://your-domain.com')

class TestingConfig(Config):
    """测试环境配置"""
    TESTING = True
    SQLITE_PATH = ':memory:'
    
    @classmethod
    def get_database_uri(cls):
        return 'sqlite:///:memory:'

# 配置映射
config_map = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig
}

def get_config():
    """获取当前环境配置"""
    env = os.environ.get('FLASK_ENV', 'development')
    return config_map.get(env, DevelopmentConfig)
