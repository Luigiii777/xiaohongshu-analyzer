// 内存数据存储
let posts = [];
let carModels = new Set();

// 初始化数据库（从JSON文件加载数据，如果存在）
function initDatabase() {
  // Vercel环境使用内存存储，数据会丢失
  // 如需要持久化，建议定期导出数据
  console.log('数据库初始化完成（内存存储模式）');
}

// 插入或更新数据（去重覆盖）
function upsertPost(data) {
  const postId = data['笔记ID'] || data.note_id || '';

  if (!postId) {
    throw new Error('笔记ID不能为空');
  }

  const post = {
    id: null, // 自动生成
    note_id: postId,
    note_link: data['笔记链接'] || data.note_link || '',
    note_type: data['笔记类型'] || data.note_type || '',
    note_title: data['笔记标题'] || data.note_title || '',
    note_content: data['笔记内容'] || data.note_content || '',
    like_count: parseInt(data['点赞量'] || data.like_count || 0),
    collect_count: parseInt(data['收藏量'] || data.collect_count || 0),
    comment_count: parseInt(data['评论量'] || data.comment_count || 0),
    share_count: parseInt(data['分享量'] || data.share_count || 0),
    publish_time: data['发布时间'] || data.publish_time || '',
    update_time: data['更新时间'] || data.update_time || '',
    ip_address: data['IP地址'] || data.ip_address || '',
    blogger_id: data['博主ID'] || data.blogger_id || '',
    blogger_link: data['博主链接'] || data.blogger_link || '',
    blogger_name: data['博主昵称'] || data.blogger_name || '',
    image_count: parseInt(data['图片数量'] || data.image_count || 0),
    cover_link: data['笔记封面链接'] || data.cover_link || '',
    image_link: data['笔记图片链接'] || data.image_link || '',
    video_duration: data['笔记视频时长'] || data.video_duration || '',
    video_link: data['笔记视频链接'] || data.video_link || '',
    car_model: data['车型'] || data.car_model || '',
    created_at: new Date().toISOString()
  };

  // 查找是否已存在
  const existingIndex = posts.findIndex(p => p.note_id === post.note_id);

  if (existingIndex >= 0) {
    // 更新现有记录
    post.id = posts[existingIndex].id;
    posts[existingIndex] = post;
  } else {
    // 插入新记录
    post.id = posts.length + 1;
    posts.push(post);
  }

  // 添加车型到集合
  if (post.car_model) {
    carModels.add(post.car_model);
  }
}

// 查询帖子（带筛选）
function queryPosts(filters) {
  let results = [...posts];

  if (filters.车型) {
    results = results.filter(p => p.car_model === filters.车型);
  }

  if (filters.开始时间) {
    results = results.filter(p => p.publish_time >= filters.开始时间);
  }

  if (filters.结束时间) {
    results = results.filter(p => p.publish_time <= filters.结束时间);
  }

  if (filters.笔记类型) {
    results = results.filter(p => p.note_type === filters.笔记类型);
  }

  if (filters.IP地区) {
    results = results.filter(p => p.ip_address === filters.IP地区);
  }

  // 排序逻辑
  if (filters.点赞量TOP) {
    results = results
      .sort((a, b) => b.like_count - a.like_count)
      .slice(0, filters.点赞量TOP);
  } else if (filters.评论量TOP) {
    results = results
      .sort((a, b) => b.comment_count - a.comment_count)
      .slice(0, filters.评论量TOP);
  } else if (filters.收藏量TOP) {
    results = results
      .sort((a, b) => b.collect_count - a.collect_count)
      .slice(0, filters.收藏量TOP);
  } else {
    results.sort((a, b) => new Date(b.publish_time) - new Date(a.publish_time));
  }

  return results;
}

// 获取统计数据
function getStats() {
  // 每月发帖数量
  const monthlyMap = new Map();
  posts.forEach(post => {
    if (post.publish_time) {
      const month = post.publish_time.substring(0, 7);
      monthlyMap.set(month, (monthlyMap.get(month) || 0) + 1);
    }
  });

  const monthlyStats = Array.from(monthlyMap.entries())
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => b.month.localeCompare(a.month));

  // 各车型发帖数量
  const carMap = new Map();
  posts.forEach(post => {
    if (post.car_model) {
      carMap.set(post.car_model, (carMap.get(post.car_model) || 0) + 1);
    }
  });

  const carStats = Array.from(carMap.entries())
    .map(([car_model, count]) => ({ car_model, count }))
    .sort((a, b) => b.count - a.count);

  // 总统计
  const totalPosts = posts.length;
  const totalStats = {
    total_posts: totalPosts,
    total_likes: posts.reduce((sum, p) => sum + p.like_count, 0),
    total_collects: posts.reduce((sum, p) => sum + p.collect_count, 0),
    total_comments: posts.reduce((sum, p) => sum + p.comment_count, 0),
    total_shares: posts.reduce((sum, p) => sum + p.share_count, 0)
  };

  return {
    monthly: monthlyStats,
    byCar: carStats,
    total: totalStats
  };
}

// 获取所有车型
function getAllCarModels() {
  return Array.from(carModels).sort();
}

// 获取总数据量
function getTotalCount() {
  return posts.length;
}

module.exports = {
  initDatabase,
  upsertPost,
  queryPosts,
  getStats,
  getAllCarModels,
  getTotalCount
};