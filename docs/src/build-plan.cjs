// node build-plan.cjs    Rebuild the plan and one-page brief. Edge, Playwright and Microsoft YaHei.
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium}=require('playwright');
async function build(){
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const files=[];
  for(const [input,dest,pages] of [['plan.html','用户测试计划.pdf',6],['brief.html','本轮优化简报.pdf',1]]){
   const page=await browser.newPage();
   await page.route(/^https?:/,r=>r.abort());
   page.on('pageerror',e=>{console.error(input,e.message);process.exitCode=1});
   await page.emulateMedia({media:'print'});
   await page.goto(pathToFileURL(path.join(__dirname,input)).href);
   await page.evaluate(()=>document.fonts.ready);
   const metrics=await page.evaluate(()=>{
    if([...document.images].some(im=>!im.naturalWidth))throw Error('Missing illustration');
    return Array.from(document.querySelectorAll('article'),p=>{
     const content=p.querySelector('main'),footer=p.querySelector('footer').getBoundingClientRect().top;
     return {page:p.dataset.part, height:p.offsetHeight,gap:Math.round(footer-content.getBoundingClientRect().bottom),overflow:Math.max(0,content.scrollWidth-content.offsetWidth)};
    });
   });
   console.table(metrics);
   if(metrics.length!==pages || metrics.some(m=>m.height>1123||m.gap<6||m.overflow>2))process.exitCode=1;
   if(!process.exitCode)files.push([path.resolve(__dirname,'../'+dest),await page.pdf({printBackground:true,preferCSSPageSize:true,tagged:true,outline:true})]);
   await page.close();
  }
  if(process.exitCode)throw Error('Check page size, overflows and required elements.');
  for(const [file,data] of files)fs.writeFileSync(file,data);
 }finally{await browser.close()}
}
build().catch(e=>{console.error(e);process.exitCode=1});
