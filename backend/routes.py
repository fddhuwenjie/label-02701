"""
API 路由模块
包含 Swagger 文档注解
"""
from flask import Blueprint, request, jsonify, Response
from flasgger import swag_from
from database import db
from models import User, Student
from utils import generate_token, require_auth, require_role, validate_student_data, validate_login_data, validate_scores
import csv
import io
import logging

logger = logging.getLogger(__name__)
api = Blueprint('api', __name__, url_prefix='/api')

@api.route('/health', methods=['GET'])
def health_check():
    """
    健康检查接口
    ---
    tags:
      - 系统
    responses:
      200:
        description: 服务正常运行
        schema:
          type: object
          properties:
            status:
              type: string
              example: ok
    """
    return jsonify({'status': 'ok', 'message': '学生成绩管理系统运行中'})

@api.route('/login', methods=['POST'])
def login():
    """
    用户登录
    ---
    tags:
      - 认证
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          required:
            - username
            - password
          properties:
            username:
              type: string
              example: admin
            password:
              type: string
              example: admin123
    responses:
      200:
        description: 登录成功
        schema:
          type: object
          properties:
            success:
              type: boolean
            user:
              type: object
            token:
              type: string
      401:
        description: 登录失败
    """
    data = request.json or {}
    
    valid, error = validate_login_data(data)
    if not valid:
        logger.warning(f"登录验证失败: {error}")
        return jsonify({'success': False, 'message': error}), 400
    
    user = User.authenticate(data['username'], data['password'])
    if user:
        token = generate_token(user['username'], user['role'], user.get('student_id'))
        logger.info(f"用户登录成功: {user['username']}")
        return jsonify({'success': True, 'user': user, 'token': token})
    
    logger.warning(f"登录失败: {data['username']}")
    return jsonify({'success': False, 'message': '用户名或密码错误'}), 401

@api.route('/students', methods=['GET'])
@require_role('admin', 'teacher')
def get_students():
    """
    获取学生列表
    ---
    tags:
      - 学生管理
    security:
      - Bearer: []
    responses:
      200:
        description: 学生列表
        schema:
          type: array
          items:
            $ref: '#/definitions/Student'
      403:
        description: 权限不足（仅管理员和教师可访问）
    """
    try:
        students = Student.query.order_by(Student.id.desc()).all()
        return jsonify([s.to_dict() for s in students])
    except Exception as e:
        logger.error(f"获取学生列表失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/students/<student_id_param>', methods=['GET'])
@require_auth
def get_student_by_sid(student_id_param):
    """
    根据学号获取学生
    ---
    tags:
      - 学生管理
    security:
      - Bearer: []
    parameters:
      - name: student_id_param
        in: path
        type: string
        required: true
    responses:
      200:
        description: 学生信息
        schema:
          $ref: '#/definitions/Student'
      403:
        description: 权限不足（学生只能查询自己的成绩）
      404:
        description: 未找到学生
    """
    try:
        user = request.current_user
        # 学生角色只能查询自己的成绩
        if user.get('role') == 'student':
            if user.get('student_id') != student_id_param:
                logger.warning(f"学生 {user.get('username')} 尝试查询他人成绩: {student_id_param}")
                return jsonify({'success': False, 'message': '只能查询自己的成绩'}), 403
        
        student = Student.query.filter_by(student_id=student_id_param).first()
        if student:
            return jsonify(student.to_dict())
        return jsonify({'success': False, 'message': '未找到学生'}), 404
    except Exception as e:
        logger.error(f"获取学生失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/students', methods=['POST'])
@require_role('admin', 'teacher')
def add_student():
    """
    添加学生
    ---
    tags:
      - 学生管理
    security:
      - Bearer: []
    parameters:
      - in: body
        name: body
        required: true
        schema:
          type: object
          required:
            - student_id
            - name
          properties:
            student_id:
              type: string
              example: "2024006"
            name:
              type: string
              example: "新同学"
            chinese:
              type: number
              example: 80
            math:
              type: number
              example: 85
            english:
              type: number
              example: 90
    responses:
      200:
        description: 添加成功
      400:
        description: 添加失败
      403:
        description: 权限不足（仅管理员和教师可操作）
    """
    data = request.json or {}
    
    valid, error = validate_student_data(data)
    if not valid:
        return jsonify({'success': False, 'message': error}), 400
    
    try:
        student = Student(
            student_id=data['student_id'],
            name=data['name'],
            chinese=float(data.get('chinese', 0)),
            math=float(data.get('math', 0)),
            english=float(data.get('english', 0))
        )
        db.session.add(student)
        db.session.commit()
        logger.info(f"学生创建成功: {data['student_id']}")
        return jsonify({'success': True, 'message': '添加成功'})
    except Exception as e:
        db.session.rollback()
        logger.error(f"添加学生失败: {e}")
        return jsonify({'success': False, 'message': '学号已存在'}), 400

@api.route('/students/<int:id>', methods=['PUT'])
@require_role('admin', 'teacher')
def update_student(id):
    """
    更新学生信息
    ---
    tags:
      - 学生管理
    security:
      - Bearer: []
    parameters:
      - name: id
        in: path
        type: integer
        required: true
      - in: body
        name: body
        required: true
        schema:
          type: object
          properties:
            name:
              type: string
            chinese:
              type: number
            math:
              type: number
            english:
              type: number
    responses:
      200:
        description: 更新成功
      403:
        description: 权限不足（仅管理员和教师可操作）
    """
    data = request.json or {}
    
    if not data.get('name'):
        return jsonify({'success': False, 'message': '姓名不能为空'}), 400
    
    # 复用成绩验证函数
    valid, error = validate_scores(data)
    if not valid:
        return jsonify({'success': False, 'message': error}), 400
    
    try:
        student = db.session.get(Student, id)
        if not student:
            return jsonify({'success': False, 'message': '学生不存在'}), 404
        
        student.name = data['name']
        student.chinese = float(data.get('chinese', 0))
        student.math = float(data.get('math', 0))
        student.english = float(data.get('english', 0))
        db.session.commit()
        logger.info(f"学生更新成功: ID={id}")
        return jsonify({'success': True, 'message': '更新成功'})
    except Exception as e:
        db.session.rollback()
        logger.error(f"更新学生失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/students/<int:id>', methods=['DELETE'])
@require_role('admin', 'teacher')
def delete_student(id):
    """
    删除学生
    ---
    tags:
      - 学生管理
    security:
      - Bearer: []
    parameters:
      - name: id
        in: path
        type: integer
        required: true
    responses:
      200:
        description: 删除成功
      403:
        description: 权限不足（仅管理员和教师可操作）
    """
    try:
        student = db.session.get(Student, id)
        if student:
            db.session.delete(student)
            db.session.commit()
            logger.info(f"学生删除成功: ID={id}")
        return jsonify({'success': True, 'message': '删除成功'})
    except Exception as e:
        db.session.rollback()
        logger.error(f"删除学生失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/statistics', methods=['GET'])
@require_role('admin', 'teacher')
def get_statistics():
    """
    获取统计信息
    ---
    tags:
      - 统计分析
    security:
      - Bearer: []
    responses:
      200:
        description: 统计数据
      403:
        description: 权限不足（仅管理员和教师可访问）
    """
    try:
        stats = Student.get_statistics()
        return jsonify(stats)
    except Exception as e:
        logger.error(f"获取统计失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/statistics/distribution', methods=['GET'])
@require_role('admin', 'teacher')
def get_distribution():
    """
    获取分数段分布
    ---
    tags:
      - 统计分析
    security:
      - Bearer: []
    responses:
      200:
        description: 分布数据
      403:
        description: 权限不足（仅管理员和教师可访问）
    """
    try:
        dist = Student.get_distribution()
        return jsonify(dist)
    except Exception as e:
        logger.error(f"获取分布失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/statistics/ranking', methods=['GET'])
@require_role('admin', 'teacher')
def get_ranking():
    """
    获取成绩排名
    ---
    tags:
      - 统计分析
    security:
      - Bearer: []
    responses:
      200:
        description: 排名数据
      403:
        description: 权限不足（仅管理员和教师可访问）
    """
    try:
        ranking = Student.get_ranking()
        return jsonify(ranking)
    except Exception as e:
        logger.error(f"获取排名失败: {e}")
        return jsonify({'success': False, 'message': '服务器错误'}), 500

@api.route('/export', methods=['GET'])
@require_role('admin', 'teacher')
def export_csv():
    """
    导出学生数据为CSV
    ---
    tags:
      - 数据导入导出
    security:
      - Bearer: []
    produces:
      - text/csv
    responses:
      200:
        description: CSV文件
      403:
        description: 权限不足（仅管理员和教师可操作）
    """
    try:
        students = Student.query.order_by(Student.id).all()
        
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(['学号', '姓名', '语文', '数学', '英语'])
        for s in students:
            writer.writerow([s.student_id, s.name, s.chinese, s.math, s.english])
        
        logger.info("数据导出成功")
        # 添加 UTF-8 BOM 以便 Excel 正确识别中文编码
        csv_content = '\ufeff' + output.getvalue()
        return Response(
            csv_content.encode('utf-8'),
            mimetype='text/csv; charset=utf-8',
            headers={'Content-Disposition': 'attachment; filename=students.csv'}
        )
    except Exception as e:
        logger.error(f"导出失败: {e}")
        return jsonify({'success': False, 'message': '导出失败'}), 500

@api.route('/import', methods=['POST'])
@require_role('admin', 'teacher')
def import_csv():
    """
    从CSV导入学生数据
    ---
    tags:
      - 数据导入导出
    security:
      - Bearer: []
    consumes:
      - multipart/form-data
    parameters:
      - name: file
        in: formData
        type: file
        required: true
    responses:
      200:
        description: 导入成功
      403:
        description: 权限不足（仅管理员和教师可操作）
    """
    if 'file' not in request.files:
        return jsonify({'success': False, 'message': '未上传文件'}), 400
    
    file = request.files['file']
    if not file.filename.endswith('.csv'):
        return jsonify({'success': False, 'message': '请上传CSV文件'}), 400
    
    try:
        raw_content = file.stream.read()
        # 尝试多种编码：UTF-8, GBK (Windows中文), GB2312, UTF-8 with BOM
        encodings = ['utf-8-sig', 'utf-8', 'gbk', 'gb2312', 'gb18030', 'latin-1']
        content = None
        for encoding in encodings:
            try:
                content = raw_content.decode(encoding)
                break
            except (UnicodeDecodeError, LookupError):
                continue
        
        if content is None:
            return jsonify({'success': False, 'message': 'CSV文件编码不支持，请使用UTF-8或GBK编码'}), 400
        
        reader = csv.DictReader(io.StringIO(content))
        
        imported = 0
        errors = []
        row_num = 1
        
        for row in reader:
            row_num += 1
            
            # 清理字段名（去除空格和BOM字符）
            cleaned_row = {k.strip().replace('\ufeff', ''): v.strip() if v else '' for k, v in row.items()}
            
            # 获取学号和姓名
            student_id = cleaned_row.get('学号', cleaned_row.get('student_id', ''))
            name = cleaned_row.get('姓名', cleaned_row.get('name', ''))
            
            # 跳过空行
            if not student_id and not name:
                continue
            
            # 解析成绩，处理空值和非数字
            def parse_score(value):
                if value is None or value == '':
                    return 0
                try:
                    return float(value)
                except (ValueError, TypeError):
                    return 0
            
            data = {
                'student_id': student_id,
                'name': name,
                'chinese': parse_score(cleaned_row.get('语文', cleaned_row.get('chinese', 0))),
                'math': parse_score(cleaned_row.get('数学', cleaned_row.get('math', 0))),
                'english': parse_score(cleaned_row.get('英语', cleaned_row.get('english', 0)))
            }
            
            valid, error_msg = validate_student_data(data)
            if valid:
                existing = Student.query.filter_by(student_id=data['student_id']).first()
                if existing:
                    existing.name = data['name']
                    existing.chinese = data['chinese']
                    existing.math = data['math']
                    existing.english = data['english']
                else:
                    student = Student(**data)
                    db.session.add(student)
                imported += 1
            else:
                errors.append(f"第{row_num}行: {error_msg}")
        
        db.session.commit()
        
        msg = f'成功导入 {imported} 条记录'
        if errors:
            msg += f'，{len(errors)}条失败'
        
        logger.info(f"数据导入完成: {imported}条成功, {len(errors)}条失败")
        return jsonify({'success': True, 'message': msg, 'errors': errors[:10]})
    except Exception as e:
        db.session.rollback()
        logger.error(f"导入失败: {e}")
        return jsonify({'success': False, 'message': f'导入失败: {str(e)}'}), 400
