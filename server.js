// 在文件开头添加静态文件服务中间件
app.use(express.static('public'));

// 修改端口设置（Render使用环境变量PORT）
const port = process.env.PORT || 3000;

const express = require('express');
const axios = require('axios');
const app = express();
const port = 3000;

// 中间件
app.use(express.json());

// 代理GitHub API请求
app.post('/api/github', async (req, res) => {
  try {
    const { token, method, endpoint, data } = req.body;
    
    const response = await axios({
      method: method || 'GET',
      url: `https://api.github.com${endpoint}`,
      headers: {
        Authorization: `token ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'GitHub-Whitelist-Manager'
      },
      data
    });
    
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: error.message
    });
  }
});

// 获取仓库文件内容
app.post('/api/repo-content', async (req, res) => {
  const { token, owner, repo, path, branch } = req.body;
  
  try {
    const response = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch || 'main'}`,
      {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': 'GitHub-Whitelist-Manager'
        }
      }
    );
    
    // Base64解码内容
    const content = Buffer.from(response.data.content, 'base64').toString('utf8');
    res.json({ content, sha: response.data.sha });
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: error.message
    });
  }
});

// 更新仓库文件
app.post('/api/update-repo', async (req, res) => {
  const { token, owner, repo, path, content, sha, message, branch } = req.body;
  
  try {
    const response = await axios.put(
      `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
      {
        message: message || 'Update whitelist',
        content: Buffer.from(content).toString('base64'),
        sha,
        branch: branch || 'main'
      },
      {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': 'GitHub-Whitelist-Manager'
        }
      }
    );
    
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      error: error.message
    });
  }
});

// 启动服务器
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});