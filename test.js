const { execSync } = require('child_process');
try {
  execSync('npm run build', { stdio: 'pipe' });
  console.log('Build successful!');
} catch (error) {
  console.log('Build failed:', error.stdout?.toString() || error.message);
}
