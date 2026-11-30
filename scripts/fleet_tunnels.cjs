const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CF_BIN = 'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Daily Dashboard\\cloudflared.exe';

const TUNNEL_TARGETS = [
  {
    name: 'daily-satellite-fleet',
    port: 3001,
    protocol: 'http2',
    outputFiles: [
      'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Daily Dashboard\\data\\tunnel_url.json',
      'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Daily Dashboard\\mackie-board\\data\\tunnel_url.json',
      'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Mackie Mom Board\\data\\tunnel_url.json',
      'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Central Command Hub\\core_state\\tunnel_url.json'
    ]
  },
  {
    name: 'central-command-hub',
    port: 4000,
    protocol: 'http2',
    outputFiles: [
      'c:\\Users\\micha\\OneDrive\\Desktop\\ANTIGRAVITY PROJECTS\\Central Command Hub\\core_state\\hub_tunnel_url.json'
    ]
  }
];

function writeJsonSafe(filePath, data) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error(`[TunnelManager] Error writing ${filePath}:`, err.message);
  }
}

function startManagedTunnel(target) {
  console.log(`[TunnelManager] Starting Cloudflare Tunnel for ${target.name} (port ${target.port})...`);
  
  const args = ['tunnel', '--url', `http://localhost:${target.port}`, '--protocol', target.protocol || 'http2'];
  const cf = spawn(CF_BIN, args, { windowsHide: true });

  let activeUrl = null;

  const handleOutput = (chunk) => {
    const text = chunk.toString();
    const match = text.match(/https:\/\/[a-zA-Z0-9-]+\.trycloudflare\.com/);
    if (match && match[0] && match[0] !== activeUrl) {
      activeUrl = match[0];
      const payload = {
        name: target.name,
        port: target.port,
        url: activeUrl,
        executiveUrl: `${activeUrl}/`,
        mackieUrl: `${activeUrl}/mackie/`,
        tripUrl: `${activeUrl}/trip-planner/`,
        protocol: `${target.protocol} (Riverpoint WiFi & iPhone ADP Compatible)`,
        updatedAt: new Date().toISOString(),
        status: 'ONLINE'
      };

      console.log(`[TunnelManager] >>> LIVE ${target.name} HTTPS URL: ${activeUrl} <<<`);
      for (const outFile of target.outputFiles) {
        writeJsonSafe(outFile, payload);
      }
    }
  };

  cf.stdout.on('data', handleOutput);
  cf.stderr.on('data', handleOutput);

  cf.on('close', (code) => {
    console.warn(`[TunnelManager] Tunnel for ${target.name} exited (code ${code}). Restarting in 5s...`);
    activeUrl = null;
    setTimeout(() => startManagedTunnel(target), 5000);
  });

  cf.on('error', (err) => {
    console.error(`[TunnelManager] Error in tunnel ${target.name}:`, err.message);
  });

  return cf;
}

console.log('====================================================');
console.log('🚀 ANTIGRAVITY FLEET TUNNEL MANAGER ACTIVE');
console.log('====================================================');

TUNNEL_TARGETS.forEach(target => {
  startManagedTunnel(target);
});
