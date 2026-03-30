const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const database = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 静态文件服务（前端）
app.use(express.static(path.join(__dirname, '../client')));

// 初始化数据库
database.initDatabase();

// ==================== API 路由 ====================

// 上传JSON文件（批量）
app.post('/api/upload', (req, res) => {
  try {
    const { 车型, 数据 } = req.body;

    if (!车型 || !数据 || !Array.isArray(数据)) {
      return res.status(400).json({ success: false, message: '参数错误' });
    }

    // 批量插入或更新数据
    let successCount = 0;
    let errorCount = 0;

    数据.forEach(post => {
      try {
        database.upsertPost({
          ...post,
          车型
        });
        successCount++;
      } catch (err) {
        errorCount++;
        console.error('插入数据失败:', err.message);
      }
    });

    res.json({
      success: true,
      message: `成功上传 ${successCount} 条数据，失败 ${errorCount} 条`
    });
  } catch (err) {
    console.error('上传失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 单条上传
app.post('/api/upload/single', (req, res) => {
  try {
    const data = req.body;

    if (!data.车型) {
      return res.status(400).json({ success: false, message: '必须填写车型' });
    }

    database.upsertPost(data);
    res.json({ success: true, message: '上传成功' });
  } catch (err) {
    console.error('上传失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 查询帖子（带筛选）
app.get('/api/posts', (req, res) => {
  try {
    const {
      车型,
      开始时间,
      结束时间,
      点赞量TOP,
      评论量TOP,
      收藏量TOP,
      笔记类型,
      IP地区
    } = req.query;

    const posts = database.queryPosts({
      车型,
      开始时间,
      结束时间,
      点赞量TOP: 点赞量TOP ? parseInt(点赞量TOP) : null,
      评论量TOP: 评论量TOP ? parseInt(评论量TOP) : null,
      收藏量TOP: 收藏量TOP ? parseInt(收藏量TOP) : null,
      笔记类型,
      IP地区
    });

    res.json({ success: true, data: posts });
  } catch (err) {
    console.error('查询失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 获取统计数据
app.get('/api/stats', (req, res) => {
  try {
    const stats = database.getStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    console.error('获取统计失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 获取所有车型
app.get('/api/cars', (req, res) => {
  try {
    const cars = database.getAllCarModels();
    res.json({ success: true, data: cars });
  } catch (err) {
    console.error('获取车型失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 导出Excel
app.get('/api/export', (req, res) => {
  try {
    const {
      车型,
      开始时间,
      结束时间,
      点赞量TOP,
      评论量TOP,
      收藏量TOP,
      笔记类型,
      IP地区
    } = req.query;

    const posts = database.queryPosts({
      车型,
      开始时间,
      结束时间,
      点赞量TOP: 点赞量TOP ? parseInt(点赞量TOP) : null,
      评论量TOP: 评论量TOP ? parseInt(评论量TOP) : null,
      收藏量TOP: 收藏量TOP ? parseInt(收藏量TOP) : null,
      笔记类型,
      IP地区
    });

    const ExcelJS = require('exceljs');
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('小红书笔记数据');

    // 添加表头
    worksheet.columns = [
      { header: '笔记ID', key: 'note_id', width: 30 },
      { header: '笔记链接', key: 'note_link', width: 50 },
      { header: '笔记类型', key: 'note_type', width: 10 },
      { header: '笔记标题', key: 'note_title', width: 30 },
      { header: '笔记内容', key: 'note_content', width: 50 },
      { header: '点赞量', key: 'like_count', width: 10 },
      { header: '收藏量', key: 'collect_count', width: 10 },
      { header: '评论量', key: 'comment_count', width: 10 },
      { header: '分享量', key: 'share_count', width: 10 },
      { header: '发布时间', key: 'publish_time', width: 20 },
      { header: '更新时间', key: 'update_time', width: 20 },
      { header: 'IP地址', key: 'ip_address', width: 15 },
      { header: '博主ID', key: 'blogger_id', width: 30 },
      { header: '博主链接', key: 'blogger_link', width: 50 },
      { header: '博主昵称', key: 'blogger_name', width: 20 },
      { header: '图片数量', key: 'image_count', width: 10 },
      { header: '笔记封面链接', key: 'cover_link', width: 50 },
      { header: '笔记图片链接', key: 'image_link', width: 50 },
      { header: '笔记视频时长', key: 'video_duration', width: 15 },
      { header: '笔记视频链接', key: 'video_link', width: 50 },
      { header: '车型', key: 'car_model', width: 15 }
    ];

    // 添加数据行
    posts.forEach(post => {
      worksheet.addRow(post);
    });

    // 设置响应头
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    const filename = `小红书数据_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

    // 生成并返回Excel文件
    workbook.xlsx.write(res).then(() => res.end());
  } catch (err) {
    console.error('导出失败:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// 默认路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});

module.exports = app;