"""
数据模型模块
使用 SQLAlchemy ORM
"""
from datetime import datetime
from database import db
from utils import verify_password

class User(db.Model):
    """用户模型"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # admin, teacher, student
    name = db.Column(db.String(50), nullable=False)
    student_id = db.Column(db.String(20), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'username': self.username,
            'role': self.role,
            'name': self.name,
            'student_id': self.student_id
        }
    
    @staticmethod
    def authenticate(username, password):
        """用户认证"""
        user = User.query.filter_by(username=username).first()
        if user and verify_password(password, user.password):
            return user.to_dict()
        return None

class Student(db.Model):
    """学生模型"""
    __tablename__ = 'students'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.String(20), unique=True, nullable=False, index=True)
    name = db.Column(db.String(50), nullable=False)
    chinese = db.Column(db.Float, default=0)
    math = db.Column(db.Float, default=0)
    english = db.Column(db.Float, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    @property
    def total(self):
        return round(self.chinese + self.math + self.english, 1)
    
    @property
    def average(self):
        return round(self.total / 3, 2)
    
    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'name': self.name,
            'chinese': self.chinese,
            'math': self.math,
            'english': self.english,
            'total': self.total,
            'average': self.average,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    @staticmethod
    def get_statistics():
        """获取统计信息"""
        from sqlalchemy import func
        
        result = db.session.query(
            func.count(Student.id).label('total'),
            func.avg(Student.chinese).label('avg_chinese'),
            func.avg(Student.math).label('avg_math'),
            func.avg(Student.english).label('avg_english'),
            func.max(Student.chinese).label('max_chinese'),
            func.max(Student.math).label('max_math'),
            func.max(Student.english).label('max_english'),
            func.min(Student.chinese).label('min_chinese'),
            func.min(Student.math).label('min_math'),
            func.min(Student.english).label('min_english'),
        ).first()
        
        return {
            'total_students': result.total or 0,
            'avg_chinese': round(result.avg_chinese or 0, 2),
            'avg_math': round(result.avg_math or 0, 2),
            'avg_english': round(result.avg_english or 0, 2),
            'max_chinese': result.max_chinese or 0,
            'max_math': result.max_math or 0,
            'max_english': result.max_english or 0,
            'min_chinese': result.min_chinese or 0,
            'min_math': result.min_math or 0,
            'min_english': result.min_english or 0,
        }
    
    @staticmethod
    def get_distribution():
        """获取分数段分布"""
        result = {'chinese': [], 'math': [], 'english': []}
        ranges = [(0, 60, '不及格'), (60, 70, '60-69'), (70, 80, '70-79'), (80, 90, '80-89'), (90, 101, '90-100')]
        
        for subject in ['chinese', 'math', 'english']:
            for low, high, label in ranges:
                count = Student.query.filter(
                    getattr(Student, subject) >= low,
                    getattr(Student, subject) < high
                ).count()
                result[subject].append({'range': label, 'count': count})
        
        return result
    
    @staticmethod
    def get_ranking(limit=10):
        """获取排名"""
        students = Student.query.order_by(
            (Student.chinese + Student.math + Student.english).desc()
        ).limit(limit).all()
        
        return [
            {**s.to_dict(), 'rank': i + 1}
            for i, s in enumerate(students)
        ]
