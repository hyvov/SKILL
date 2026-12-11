import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'out');
const cfg=JSON.parse(await readFile(path.join(root,'config.json'),'utf8'));
if(!cfg.letters?.length||!cfg.cards?.length||cfg.hole.start+cfg.hole.duration>=cfg.duration)throw Error('Check title, cards and hold duration');
await mkdir(out,{recursive:true});
const candidates=[process.env.BROWSER_EXECUTABLE,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].filter(Boolean);
let executablePath;for(const p of candidates){try{await access(p);executablePath=p;break}catch{/* Try the next installed browser. */}}
if(!executablePath)throw Error('Set BROWSER_EXECUTABLE to an installed Chromium browser');
const server=createServer(async(req,res)=>{try{
 const relative=decodeURIComponent(req.url==='/'?'index.html':req.url.slice(1).split('?')[0]);const file=path.resolve(root,relative);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 const mime={'.png':'image/png','.html':'text/html','.js':'application/javascript','.json':'application/json'};
 res.setHeader('Content-Type',mime[path.extname(file)]??'application/octet-stream');res.end(await readFile(file));
}catch{res.writeHead(404);res.end()}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser,encoder;
function command(binary,args){return new Promise((resolve,reject)=>{const p=spawn(binary,args,{cwd:root,stdio:'inherit'});p.once('error',reject);p.once('close',code=>code===0?resolve():reject(Error(`${binary} exited ${code}`)));});}
try{
 browser=await chromium.launch({executablePath,headless:true});
 const page=await browser.newPage({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:1});let pageError;
 page.on('pageerror',e=>{pageError=e});await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.waitForFunction(()=>window.READY,{},{timeout:30000});if(pageError)throw pageError;
 await writeFile(path.join(out,'review.json'),JSON.stringify(await page.evaluate(()=>window.REVIEW),null,2));
 for(const item of cfg.reviewFrames){await page.evaluate(t=>window.render(t),item.time);if(pageError)throw pageError;await page.screenshot({path:path.join(out,`${item.name}.jpg`),type:'jpeg',quality:95});if(item.name==='brand')await page.screenshot({path:path.join(out,'poster.jpg'),type:'jpeg',quality:95});}
 if(!process.argv.includes('--stills')){
  encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-r',String(cfg.fps),'-i','pipe:0','-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p',path.join(out,'picture.mp4')],{stdio:['pipe','inherit','inherit']});
  let encoderError;encoder.on('error',e=>{encoderError=e});encoder.stdin.on('error',e=>{encoderError=e});
  const done=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('close',code=>code===0?resolve():reject(Error(`ffmpeg encoding failed ${code}`)));});done.catch(()=>{});
  const frames=Math.round(cfg.duration*cfg.fps);
  for(let f=0;f<frames;f++){
   if(pageError)throw pageError;if(encoderError)throw encoderError;
   await page.evaluate(t=>window.render(t),f/cfg.fps);const image=await page.screenshot({type:'jpeg',quality:95});
   if(!encoder.stdin.write(image))await Promise.race([once(encoder.stdin,'drain'),done]);
   if(f%60===0)console.log(`Rendered ${f}/${frames}`);
  }
  encoder.stdin.end();await done;
  if(cfg.sound.enabled){await command(process.env.PYTHON_EXECUTABLE??(process.platform==='win32'?'python':'python3'),['audio.py']);await command('ffmpeg',['-v','error','-y','-i','out/picture.mp4','-i','out/sound.wav','-c:v','copy','-af','loudnorm=I=-14:TP=-1:LRA=7','-c:a','aac','-b:a','192k','-movflags','+faststart','out/intro.mp4']);}
  else{await command('ffmpeg',['-v','error','-y','-i','out/picture.mp4','-c','copy','-movflags','+faststart','out/intro.mp4']);}
  console.log(path.join(out,'intro.mp4'));
 }
}finally{if(encoder&&encoder.exitCode===null)encoder.kill();if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
