module.exports = {
  apps: [{
    name: 'lumen-app',
    script: 'C:\\Program Files\\nodejs\\node.exe',
    args: 'node_modules/next/dist/bin/next start -H 0.0.0.0',
    cwd: 'C:\\Users\\Toninho\\lumen-app',
    env: {
      NODE_ENV: 'production',
    },
    windowsHide: true,
  }],
};