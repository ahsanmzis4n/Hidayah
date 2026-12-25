// Adds permissions, portrait lock, app icon and version number to the generated Android project.
const fs = require('fs');
const M = 'android/app/src/main/AndroidManifest.xml';
let x = fs.readFileSync(M, 'utf8');
const perms = ['ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','POST_NOTIFICATIONS','USE_EXACT_ALARM','RECEIVE_BOOT_COMPLETED','VIBRATE']
  .map(p => `    <uses-permission android:name="android.permission.${p}" />`).join('\n');
x = x.replace('</manifest>', perms + '\n</manifest>');
x = x.replace('<activity', '<activity android:screenOrientation="portrait"');
fs.writeFileSync(M, x);
const res = 'android/app/src/main/res';
fs.rmSync(`${res}/mipmap-anydpi-v26`, { recursive: true, force: true });
for (const d of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'])
  for (const f of ['ic_launcher','ic_launcher_round','ic_launcher_foreground'])
    fs.copyFileSync('assets/icon.png', `${res}/mipmap-${d}/${f}.png`);
const G = 'android/app/build.gradle';
const run = Number(process.argv[2] || 1);
fs.writeFileSync(G, fs.readFileSync(G, 'utf8').replace(/versionCode \d+/, `versionCode ${run}`).replace(/versionName "[^"]*"/, `versionName "1.0.${run}"`));
