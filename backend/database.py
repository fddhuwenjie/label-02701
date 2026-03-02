"""
数据库模块
支持 SQLAlchemy ORM 和 Flask-Migrate
"""
import logging
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

logger = logging.getLogger(__name__)

db = SQLAlchemy()
migrate = Migrate()

_initialized = False

def init_db(app):
    """初始化数据库"""
    global _initialized
    
    db.init_app(app)
    migrate.init_app(app, db)
    
    with app.app_context():
        # 必须先导入模型，否则 create_all 不知道要创建哪些表
        from models import Student, User
        
        # 创建所有表
        db.create_all()
        logger.info("数据库表创建完成")
        
        # 确保表已创建后再初始化数据
        if not _initialized:
            _init_test_data()
            _initialized = True
            
        logger.info("数据库初始化完成")

def _init_test_data():
    """初始化测试数据"""
    from models import Student, User
    from utils import hash_password
    
    try:
        # 初始化用户
        if User.query.count() == 0:
            users = [
                User(username='admin', password=hash_password('admin123'), role='admin', name='管理员'),
                User(username='teacher', password=hash_password('teacher123'), role='teacher', name='张老师'),
                User(username='student', password=hash_password('student123'), role='student', name='李同学', student_id='2024001'),
            ]
            db.session.add_all(users)
            logger.info("初始用户创建完成")
        
        # 初始化学生
        if Student.query.count() == 0:
            students = [
                Student(student_id='2024001', name='李同学', chinese=85, math=90, english=88),
                Student(student_id='2024002', name='王小明', chinese=78, math=82, english=75),
                Student(student_id='2024003', name='张小红', chinese=92, math=88, english=95),
                Student(student_id='2024004', name='刘小华', chinese=65, math=70, english=68),
                Student(student_id='2024005', name='陈小强', chinese=88, math=95, english=82),
            ]
            db.session.add_all(students)
            logger.info("测试学生数据创建完成")
        
        db.session.commit()
    except Exception as e:
        logger.error(f"初始化测试数据失败: {e}")
        db.session.rollback()
