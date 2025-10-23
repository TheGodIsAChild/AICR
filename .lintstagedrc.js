module.exports = {
  // TypeScript 文件
  '*.{ts,tsx}': [
    'eslint --fix',
    'prettier --write',
    'git add'
  ],
  
  // JSON 文件
  '*.json': [
    'prettier --write',
    'git add'
  ],
  
  // Markdown 文件
  '*.md': [
    'prettier --write',
    'git add'
  ],
  
  // YAML 文件
  '*.{yml,yaml}': [
    'prettier --write',
    'git add'
  ]
}
