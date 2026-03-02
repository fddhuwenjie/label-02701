"""
学生成绩管理系统 - Flask 后端应用
支持 Swagger API 文档
"""
import os
import logging
from flask import Flask, send_from_directory
from flask_cors import CORS
from flasgger import Swagger
from config import get_config
from database import init_db

# 配置日志
config = get_config()
logging.basicConfig(
    level=getattr(logging, config.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(config.LOG_FILE, encoding='utf-8'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# 获取前端目录的绝对路径
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_ADMIN_DIR = os.path.join(BASE_DIR, '..', 'frontend-admin')
FRONTEND_USER_DIR = os.path.join(BASE_DIR, '..', 'frontend-user')

def create_app(config_class=None):
    """应用工厂函数"""
    app = Flask(__name__)
    
    # 加载配置
    if config_class is None:
        config_class = get_config()
    
    app.config['SECRET_KEY'] = config_class.SECRET_KEY
    app.config['SQLALCHEMY_DATABASE_URI'] = config_class.get_database_uri()
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Swagger 配置
    app.config['SWAGGER'] = {
        'title': '学生成绩管理系统 API',
        'version': '1.0.0',
        'description': '学生成绩管理系统后端 API 接口文档',
        'termsOfService': '',
        'specs_route': '/api/docs/'
    }
    Swagger(app)
    
    # CORS 配置
    cors_origins = config_class.CORS_ORIGINS
    if cors_origins == '*':
        origins_list = ["*", "null", "file://"]
    else:
        origins_list = [o.strip() for o in cors_origins.split(',')]
    
    CORS(app, resources={
        r"/api/*": {
            "origins": origins_list,
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"]
        }
    })
    
    # 初始化数据库
    init_db(app)
    
    # 注册路由
    from routes import api
    app.register_blueprint(api)
    
    # ========== 管理后台前端路由 ==========
    @app.route('/')
    def serve_admin_index():
        """管理后台首页"""
        return send_from_directory(FRONTEND_ADMIN_DIR, 'index.html')
    
    @app.route('/<path:filename>')
    def serve_admin_static(filename):
        """管理后台静态文件"""
        # 排除 API 和学生端路由
        if filename.startswith('api/') or filename.startswith('user'):
            return {'success': False, 'message': '接口不存在'}, 404
        return send_from_directory(FRONTEND_ADMIN_DIR, filename)
    
    # ========== 学生端前端路由 ==========
    @app.route('/user')
    @app.route('/user/')
    def serve_user_index():
        """学生端首页"""
        return send_from_directory(FRONTEND_USER_DIR, 'index.html')
    
    @app.route('/user/style.css')
    def serve_user_css():
        """学生端样式"""
        return send_from_directory(FRONTEND_USER_DIR, 'style.css')
    
    @app.route('/user/script.js')
    def serve_user_js():
        """学生端脚本"""
        return send_from_directory(FRONTEND_USER_DIR, 'script.js')
    
    @app.route('/user/<path:filename>')
    def serve_user_static(filename):
        """学生端其他静态文件"""
        return send_from_directory(FRONTEND_USER_DIR, filename)
    
    # 错误处理
    @app.errorhandler(404)
    def not_found(e):
        return {'success': False, 'message': '接口不存在'}, 404
    
    @app.errorhandler(500)
    def server_error(e):
        logger.error(f"服务器错误: {e}")
        return {'success': False, 'message': '服务器内部错误'}, 500
    
    logger.info(f"应用启动成功 - 数据库: {config_class.DB_TYPE}")
    return app

app = create_app()

if __name__ == '__main__':
    is_production = os.environ.get('FLASK_ENV') == 'production'
    port = int(os.environ.get('PORT', 5050))
    
    print("=" * 50)
    print("学生成绩管理系统后端")
    print("=" * 50)
    print(f"运行模式: {'生产' if is_production else '开发'}")
    print(f"管理后台: http://127.0.0.1:{port}/")
    print(f"学生端: http://127.0.0.1:{port}/user/")
    print(f"API文档: http://127.0.0.1:{port}/api/docs/")
    print("=" * 50)
    
    app.run(debug=not is_production, host='0.0.0.0', port=port)
