const Database = require('better-sqlite3');
const path = require('path');

// 数据库文件路径（Vercel使用/tmp目录，本地使用项目目录）
const DB_PATH = process.env.NODE_ENV === 'production'
  ? '/tmp/xiaohongshu.db'
  : path.join(__dirname, 'xiaohongshu.db');

let db;

// 初始化数据库
function initDatabase() {
  db = new Database(DB_PATH);

  // 创建表
  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      note_id TEXT NOT NULL UNIQUE,
      note_link TEXT,
      note_type TEXT,
      note_title TEXT,
      note_content TEXT,
      like_count INTEGER DEFAULT 0,
      collect_count INTEGER DEFAULT 0,
      comment_count INTEGER DEFAULT 0,
      share_count INTEGER DEFAULT 0,
      publish_time TEXT,
      update_time TEXT,
      ip_address TEXT,
      blogger_id TEXT,
      blogger_link TEXT,
      blogger_name TEXT,
      image_count INTEGER DEFAULT 0,
      cover_link TEXT,
      image_link TEXT,
      video_duration TEXT,
      video_link TEXT,
      car_model TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建索引（提升查询性能）
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_car_model ON posts(car_model);
    CREATE INDEX IF NOT EXISTS idx_publish_time ON posts(publish_time);
    CREATE INDEX IF NOT EXISTS idx_like_count ON posts(like_count);
    CREATE INDEX IF NOT EXISTS idx_note_type ON posts(note_type);
    CREATE INDEX IF NOT EXISTS idx_ip_address ON posts(ip_address);
  `);

  console.log('数据库初始化完成');
}

// 插入或更新数据（去重覆盖）
function upsertPost(data) {
  const stmt = db.prepare(`
    INSERT INTO posts (
      note_id, note_link, note_type, note_title, note_content,
      like_count, collect_count, comment_count, share_count,
      publish_time, update_time, ip_address, blogger_id, blogger_link,
      blogger_name, image_count, cover_link, image_link,
      video_duration, video_link, car_model
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(note_id) DO UPDATE SET
      note_link = excluded.note_link,
      note_type = excluded.note_type,
      note_title = excluded.note_title,
      note_content = excluded.note_content,
      like_count = excluded.like_count,
      collect_count = excluded.collect_count,
      comment_count = excluded.comment_count,
      share_count = excluded.share_count,
      publish_time = excluded.publish_time,
      update_time = excluded.update_time,
      ip_address = excluded.ip_address,
      blogger_id = excluded.blogger_id,
      blogger_link = excluded.blogger_link,
      blogger_name = excluded.blogger_name,
      image_count = excluded.image_count,
      cover_link = excluded.cover_link,
      image_link = excluded.image_link,
      video_duration = excluded.video_duration,
      video_link = excluded.video_link,
      car_model = excluded.car_model
  `);

  stmt.run(
    data['笔记ID'] || '',
    data['笔记链接'] || '',
    data['笔记类型'] || '',
    data['笔记标题'] || '',
    data['笔记内容'] || '',
    parseInt(data['点赞量'] || 0),
    parseInt(data['收藏量'] || 0),
    parseInt(data['评论量'] || 0),
    parseInt(data['分享量'] || 0),
    data['发布时间'] || '',
    data['更新时间'] || '',
    data['IP地址'] || '',
    data['博主ID'] || '',
    data['博主链接'] || '',
    data['博主昵称'] || '',
    parseInt(data['图片数量'] || 0),
    data['笔记封面链接'] || '',
    data['笔记图片链接'] || '',
    data['笔记视频时长'] || '',
    data['笔记视频链接'] || '',
    data['车型'] || ''
  );
}

// 查询帖子（带筛选）
function queryPosts(filters) {
  let query = 'SELECT * FROM posts WHERE 1=1';
  const params = [];

  if (filters.车型) {
    query += ' AND car_model = ?';
    params.push(filters.车型);
  }

  if (filters.开始时间) {
    query += ' AND publish_time >= ?';
    params.push(filters.开始时间);
  }

  if (filters.结束时间) {
    query += ' AND publish_time <= ?';
    params.push(filters.结束时间);
  }

  if (filters.笔记类型) {
    query += ' AND note_type = ?';
    params.push(filters.笔记类型);
  }

  if (filters.IP地区) {
    query += ' AND ip_address = ?';
    params.push(filters.IP地区);
  }

  // 排序逻辑
  if (filters.点赞量TOP) {
    query += ` ORDER BY like_count DESC LIMIT ?`;
    params.push(filters.点赞量TOP);
  } else if (filters.评论量TOP) {
    query += ` ORDER BY comment_count DESC LIMIT ?`;
    params.push(filters.评论量TOP);
  } else if (filters.收藏量TOP) {
    query += ` ORDER BY collect_count DESC LIMIT ?`;
    params.push(filters.收藏量TOP);
  } else {
    query += ' ORDER BY publish_time DESC';
  }

  const stmt = db.prepare(query);
  return stmt.all(...params);
}

// 获取统计数据
function getStats() {
  // 每月发帖数量
  const monthlyStats = db.prepare(`
    SELECT
      substr(publish_time, 1, 7) as month,
      COUNT(*) as count
    FROM posts
    WHERE publish_time IS NOT NULL
    GROUP BY month
    ORDER BY month DESC
  `).all();

  // 各车型发帖数量
  const carStats = db.prepare(`
    SELECT
      car_model,
      COUNT(*) as count
    FROM posts
    GROUP BY car_model
    ORDER BY count DESC
  `).all();

  // 总统计
  const totalStats = db.prepare(`
    SELECT
      COUNT(*) as total_posts,
      SUM(like_count) as total_likes,
      SUM(collect_count) as total_collects,
      SUM(comment_count) as total_comments,
      SUM(share_count) as total_shares
    FROM posts
  `).get();

  return {
    monthly: monthlyStats,
    byCar: carStats,
    total: totalStats
  };
}

// 获取所有车型
function getAllCarModels() {
  const stmt = db.prepare('SELECT DISTINCT car_model FROM posts ORDER BY car_model');
  return stmt.all().map(row => row.car_model);
}

module.exports = {
  initDatabase,
  upsertPost,
  queryPosts,
  getStats,
  getAllCarModels
};