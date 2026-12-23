import {Workbook,SpreadsheetFile,FileBlob} from '@oai/artifact-tool';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

// Build the collection template that is bundled into the Android app.
// Supply the output path as argv[2], and optionally a folder for visual checks as argv[3].
const output=process.argv[2],previews=process.argv[3];
if(!output)throw Error('请指定 xlsx 文件名');
if(previews)await fs.mkdir(previews,{recursive:true});
const previous=process.argv[4];
if(previous){
 const old=await SpreadsheetFile.importXlsx(await FileBlob.load(previous));
 console.log((await old.inspect({kind:'sheet',include:'id,name',maxChars:520})).ndjson);
}
const book=Workbook.create({defaultFont:'微软雅黑'});
const col=n=>n?col(Math.floor((n-1)/26))+String.fromCharCode(65+(n-1)%26):'';
const defs=[
 ['样本单位','每次保留的测试有一个匿名编号。重复导入同一编号只计一次。','同一个人重测会产生新编号，分析时请核实。'],
 ['会话与任务汇总','按批次、结束状态和任务分别统计。读题尚未进入操作的题不计开始。','中止的已开始题保留在对应状态组。'],
 ['独立完成率','分子是机判 A 且未获题意重述或操作提示、帮助情况明确的编号数。分母是该组已开始本题的编号数。','设备协助单列。语义存疑时先复核再下结论。'],
 ['分级判定','A 全部完成。B 核心达成，漏次要项。C 有部分进展，关键目标未达成。D 未达成核心目标且无实质进展。E 主动放弃。','仅用于正式题。中止、未开始和旧版不补等级。'],
 ['人工复核','另存分析副本后填写浅黄色列。保留系统判定，结合已授权的录屏、访谈和上下文记录复判依据。','刷新导出会重建总表，人工结论不自动改变原始统计。'],
 ['语义判定','涉及书况描述或举报理由时，机器可能误读同义表达。证据不足时标为待核，不强行定级。','核对逐题复判与事件中的终点证据。'],
 ['问题复核','每行按批次、结束状态、题号和问题归并。人数按编号去重，影响占比为涉及人数除以本组已开始人数。','持续性与影响由研究人员复核。0 无问题，1 外观，2 轻微，3 严重，4 灾难性。'],
 ['恢复事件','面交改期和发布中断均为预设情境。未触发时单列，不计恢复失败。','首次应对和恢复耗时从异常发生起算，扣除暂停。'],
 ['首次应对','指系统观察到的第一次相关补救动作。动作时间不等于参与者察觉异常的时刻。','无明显应对时留空。'],
 ['偏差与修正','从明确提交的错误操作计起。同一类偏差修正后再出现可重新计数。','浏览备选项不判错，修正不一定代表自主恢复。'],
 ['SUS','题项 1 至 5 分。奇数题减 1，偶数题用 5 减原分。调整后求和乘 2.5，取值 0 至 100。','须填写全部十题才计分。此分值不是百分比。'],
 ['自由探索','记录教学前首次操作、探索功能和自述。记录中的首次操作不代表视线首先落在该处。','本环节无完成等级。'],
 ['前测','过去半年校内交易次数、二手平台经历、交易角色、到货提醒与自取柜使用经验。','空白表示未采集或未回答。'],
 ['用时','从授权完成、开始采集计秒。全程净计时扣除暂停与后台，包含探索、说明和问卷。','任务限时和整体中止均单列，不改作放弃。'],
 ['任务净用时','从进入操作到教学达标、正式提交、放弃或中止，扣除题内暂停和教学重做间隔。','教学重做间隔为前次达标至评分页撤销之间的时间。'],
 ['首次达标','首次满足本题所有条件的净秒数，可能早于自报完成。','最终状态以提交时为准。'],
 ['暂停与帮助','按题区分读题、操作和评分。题内用时不含读题。协助按读题及操作两阶段合计。','暂停答疑期间可继续录制。失焦或进入后台时停录。'],
 ['事件与路径','位置和持续时间来自触摸事件。点击和字段提交分别计数。检索按提交统计。','页面、点击和触摸不可直接相加。'],
 ['录像定位秒','从开始计秒扣除后台停录时间。编码可能引入少量偏差。','收音检查仅检测电平，请试听后再判断音质。'],
 ['难易度与把握','难易度从 1 极难到 7 极易。把握从 1 完全没把握到 5 非常有把握。','高把握且未达标的任务值得优先回看。'],
 ['教学','T1 至 T3 各有 6、6、7 个节点。到达节点数按题去重。偏离提示与引导回退单独计数。','纠错提示次数不等于独立错误数。'],
 ['题序与起点','第一轮 A1 B1 C1 D1，第二轮 C2 D2 A2 B2。D2 由消息开始，A2 由保温杯详情开始。','固定顺序下，练习、疲劳和情境难度可能共同影响表现。'],
 ['反馈与访谈','按题多选功能，也可只写建议。情境追问单列触发依据。未标记表示没有提出修改意见。','空白不能推断满意或不满意。'],
 ['旧版记录','迁入 4.2 和 4.3 原始单人表，保留原题序和结果。旧题本与新版不同，未采集字段留空。','旧版不计入新版任务汇总与问题频率。']
];
// Column suffixes: n integer, s seconds, u decimal, p rate, e human review.
const specs=[
 ['会话','清闲易刻用户测试总表','匿名编号:21 批次:16 结束状态:18 版本:13 开始时间:32 总时长秒:15s 净时长秒:15s 正式题已开始:17n 机判A:12n 独立完成:14n SUS得分:14u 待复核题数:17n 视频文件或状态:25 收音检查:18 累计暂停秒:16s 事件条数:14n 数据来源:16 题序:12 自愿参与:13 同意录屏:13 同意录音:13 设备系统:24 出声提醒次数:17n 校内交易:16'],
 ['任务汇总','正式任务的分组表现','任务:26 批次:16 结束状态:18 已开始人数:17n 独立完成人数:18n 独立完成率:17p A完全成功:15n B轻微遗漏:15n C部分进展:15n D失败:12n E放弃:12n 题内中止:14n 待复核:13n 技术协助人数:18n 独立用时中位秒:20s 版本:13 独立用时最短秒:20s 独立用时最长秒:20s'],
 ['任务','任务表现与完成等级','匿名编号:21 任务:26 机判结果:17 等级:11 待核理由:35 开始秒:14s 结束秒:14s 历时秒:14s 暂停秒:14s 净用时秒:15s 指导次数:14n 技术协助:14n 未确认次数:16n 读题期指导:16n 点击次数:14n 字段提交:14n 难易度1–7:15n 困难反馈:46 到达节点数:16n 偏离提示次数:17n 引导回退次数:17n 阶段:14 题序:11n 结束方式:17 完成把握1–5:18n 关键偏差:14n 偏差修正:14n 首次达标净秒:18s 终点证据:74 教学重做间隔秒:20s 批次:16 版本:13'],
 ['路径','首个操作与后续路径','匿名编号:21 题号:12 序列:12 阶段:14 题序:11n 首个功能操作:30 首操作净秒:17s 提交检索:14n 分类操作:14n 浏览商品数:16n 页面返回:14n 校验拦截:14n 首次达标净秒:18s 机判结果:17 判定说明:45 终点证据:74 起点页面:30 查看信誉:14n 集市搜索:14n 进摊次数:14n 同摊预约:14n'],
 ['背景与探索','前测背景与教学前自由探索','匿名编号:21 校内交易:16 平台经验:18 交易角色:17 到货提醒经验:20 自取柜经验:19 探索秒数:16s 首个操作:28 功能数:13n 探索功能:52 对帮我找的理解:58 出声提醒次数:17n'],
 ['异常恢复','异常触发与补救过程','匿名编号:21 题号:13 情境:20 恢复结果:18 触发时刻秒:17s 首次应对耗时秒:20s 恢复耗时秒:17s 期间指导次数:19n 异常描述:44 首次应对:42 恢复证据:46 期间技术协助:19n 期间未确认:17n'],
 ['SUS','系统可用性量表','匿名编号:21 SUS得分:15u 有效题数:14n Q1:10n Q2:10n Q3:10n Q4:10n Q5:10n Q6:10n Q7:10n Q8:10n Q9:10n Q10:10n 批次:16 结束状态:18'],
 ['暂停','暂停与主试协助','匿名编号:21 题号:13 阶段:16 暂停开始秒:17s 恢复或结束秒:19s 持续秒:14s 原因:26 帮助类别:20 补充说明:58 计入指导:16'],
 ['访谈','题后反馈与情境追问','匿名编号:21 任务:26 环节:17 难易度1–7:15n 问题:52 参与者回答:67 触发依据:43'],
 ['改进建议','逐题回顾与功能改进','匿名编号:21 轮次:11n 轮内题号:15n 任务:26 任务摘要:43 涉及功能:52 反馈状态:16 所选功能:45 选中数:14n 具体建议:68'],
 ['逐题复判','待核任务与人工复判','匿名编号:21 任务:26 机判等级:15 复核原因:42 未满足条件:42 终点证据:70 人工等级:16e 复核依据:55e 复核人代号:18e'],
 ['问题复核','按题归并的可用性问题','任务:26 批次:16 结束状态:18 问题或观察:42 影响人数:14n 出现次数:14n 重复发生人数:18n 涉及编号:46 影响与后果:43e 持续性:25e 严重度0–4:17e 复核与建议:50e 版本:13 已开始人数:16n 影响占比:16p'],
 ['事件','逐项操作时间线','匿名编号:21 序号:12n 从开始计秒:17s 净计时秒:15s 录像定位秒:17s 题号:13 界面:29 事件:23 操作或结果:80 横坐标dp:15s 纵坐标dp:15s 持续秒:14s 状态:15'],
 ['口径','研究数据判读说明','字段:25 定义:80 解释与复核:58']
];

const all=[];
for (const [idx,[name,title,words]] of specs.entries()){
 const cols=words.split(' ').map(token=>{
   const [key,w]=token.split(':');return {key,width:parseInt(w),tag:w.replace(/[0-9]/g,'')};
 });
 const sheet=book.worksheets.add(name),last=col(cols.length+1),end=name==='口径'?defs.length+5:15;
 const r=key=>sheet.getRange(key);
 const group=[0,1,6].includes(idx)?'#672467':idx>=10&&idx<=11?'#855019':idx===13?'#35425B':'#155C60';
 const font=(size,color,bold=false)=>({name:'微软雅黑',size,color,bold});
 sheet.showGridLines=false;
 r('A1:A'+end).format.columnWidth=2.5;
 r('A1:A1').format.rowHeight=9;
 r('A2:A2').format.rowHeight=35;
 r('A3:A3').format.rowHeight=24;
 r('A4:A4').format.rowHeight=6;
 r('A5:A5').format.rowHeight=30;
 const span=col(Math.min(9,cols.length+1));
 r('B2:'+span+'2').merge();
 r('B2').values=[['  '+title]];
 r('B2:'+last+'2').format={fill:group,font:font(16,'#FFFFFF',true),verticalAlignment:'center'};
 r('B3:'+span+'3').merge();
 r('B3').values=[['  清闲易刻    /    P4    ·    4.4      /      '+String(idx+1).padStart(2,'0')+'    '+name+(idx==10||idx==11?'      /      浅黄色为人工填写区，请先另存分析副本':'')]];
 r('B3:'+last+'3').format={fill:'#F3EDF6',font:font(10,group,true),verticalAlignment:'center'};
 r('B5:'+last+'5').values=[cols.map(c=>c.key)];
 r('B5:'+last+'5').format={fill:group,font:font(10,'#FFFFFF',true),verticalAlignment:'center',horizontalAlignment:'center',wrapText:true};
 for(let i=6;i<=end;i++){
   r('B'+i+':'+last+i).format={fill:i%2?'#F4F5FA':'#FCFBFD',font:font(10,'#252341'),verticalAlignment:'center',wrapText:true};
   r('A'+i).format.rowHeight=idx===13?46:26;
 }
 cols.forEach(({width,tag},k)=>{
    const c=col(k+2),cells=r(c+'6:'+c+end);
    r(c+'5').format.columnWidth=width;
    const fmt={s:'0.000',n:'0',u:'0.0',p:'0.0%'}[tag];
    if(fmt)cells.setNumberFormat(fmt);
    if(tag==='e'){cells.format.fill='#FFF0CC';r(c+'5').format.fill='#965B11';}
    else if(!k){cells.format.font=font(10,group,true);}
 });
 if(name==='口径')r('B6:D'+end).values=defs;
 if(name==='任务汇总')r('G6:G15').formulas=Array.from({length:10},(_,k)=>['=IF(E'+(k+6)+'>0,F'+(k+6)+'/E'+(k+6)+',"")']);
 if(name==='问题复核')r('P6:P15').formulas=Array.from({length:10},(_,k)=>['=IF(O'+(k+6)+'>0,F'+(k+6)+'/O'+(k+6)+',"")']);
 if(name==='SUS'){
   r('C6:D15').formulas=Array.from({length:10},(_,k)=>{
    const i=k+6,ratio='20+E'+i+'-F'+i+'+G'+i+'-H'+i+'+I'+i+'-J'+i+'+K'+i+'-L'+i+'+M'+i+'-N'+i;
    return ['=IF(COUNT(E'+i+':N'+i+')=10,2.5*('+ratio+'),"")','=IF(B'+i+'="","",COUNT(E'+i+':N'+i+'))'];
   });
 }
 sheet.freezePanes.freezeRows(5);
 sheet.freezePanes.freezeColumns(2);
 all.push({sheet,name,last,cols});
}
book.recalculate();
console.log((await book.inspect({kind:'table',range:'会话!B5:H7',include:'values,formulas',tableMaxRows:3,tableMaxCols:7,maxChars:360})).ndjson);
console.log((await book.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:10},maxChars:450})).ndjson);
const file=await SpreadsheetFile.exportXlsx(book);
await file.save(output);
const check=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
for (const {sheet,name,last,cols} of all){
 const reopened=check.worksheets.getItem(name);
 assert.deepEqual(reopened.getRange('B5:'+last+'5').values[0],cols.map(c=>c.key));
 if(previews){
    const blob=await book.render({sheetName:name,range:name==='口径'?'A1:D29':'A1:'+col(Math.min(9,cols.length+1))+'11',scale:0.74,format:'png'});
    await fs.writeFile(path.join(previews,name+'.png'),new Uint8Array(await blob.arrayBuffer()));
 }
}
const sus=check.worksheets.getItem('SUS'),scores=check.worksheets.getItem('任务汇总');
sus.getRange('E6:N7').values=[[1,5,1,5,1,5,1,5,1,5],[5,1,5,1,5,1,5,1,5,1]];
scores.getRange('E6:F6').values=[[2,1]];
check.recalculate();
assert.deepEqual(sus.getRange('C6:C7').values,[[0],[100]]);
assert.equal(scores.getRange('G6').values[0][0],0.5);
console.log('通过模板校验',all.length);




