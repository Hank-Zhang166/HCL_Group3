package cn.tsinghua.qxyk;

import android.content.Context;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;

/** A workbook is rebuilt from the deduplicated local archive for each export.
 *  The event worksheet is streamed from those files rather than retained in the heap.
 */
final class Workbook {
    private static final String[] NAMES={"练习","约好面交","出一本书","认识「帮我找」","球场之约","给旧书找新主人","为双打备拍","一趟取齐","夜归取件","提前一天收摊","预算调整","不想再被打扰"};
    private static final String[] KEYS={"全程","T1","T2","T3","A1","B1","C1","D1","A2","B2","C2","D2"};
    private static final int[] ORDER={1,2,3,4,5,6,7,10,11,8,9};
    private static final String[] GRADES={"全部完成","次要遗漏","部分进展","未达成核心","放弃"};
    private final List<List<Object[]>> tabs=blank();
    private final Set<String> codes=new HashSet<>();
    private final List<EventStream> events=new ArrayList<>();
    private final Map<List<String>,Group> groups=new LinkedHashMap<>();
    private final Map<List<String>,Issue> issues=new LinkedHashMap<>();
    private interface EventStream { void write(XlsxRows out)throws IOException; }
    private static List<List<Object[]>> blank(){
        List<List<Object[]>> list=new ArrayList<>();
        for(int i=0;i<=13;i++)list.add(new ArrayList<>());
        return list;
    }
    private void commit(String code,List<List<Object[]>> data,EventStream source){
        for(int i=1;i<=13;i++)tabs.get(i).addAll(data.get(i));
        codes.add(code);
        events.add(source);
    }
    int count(){return codes.size();}
    boolean importLegacy(File xlsx)throws IOException{
        Legacy43 old=new Legacy43(xlsx);
        if(codes.contains(old.code))return false;
        List<List<Object[]>> data=blank();
        old.details(data);
        commit(old.code,data,old::events);
        return true;
    }
    boolean append(File journal,boolean validMP4)throws IOException{
        try(BufferedReader input=Files.newBufferedReader(journal.toPath(),StandardCharsets.UTF_8)){
            Session s=new Session(new JSONObject(input.readLine()),validMP4);
            if(codes.contains(s.code))return false;
            read(input,s.code,s,null);
            s.finish();
            String id=s.code;
            commit(id,s.data,out->{
                try(BufferedReader records=Files.newBufferedReader(journal.toPath(),StandardCharsets.UTF_8)){
                    records.readLine();
                    read(records,id,null,out);
                }catch(JSONException ex){throw new IOException("无法写入时间线",ex);}
            });
            return true;
        }catch(IOException ex){throw ex;}catch(Exception ex){throw new IOException("无法读取测试记录",ex);}
    }
    private static void read(BufferedReader reader,String code,Session s,XlsxRows out)throws IOException,JSONException{
        int seq=0;
        String line;
        while((line=reader.readLine())!=null){
            JSONArray a;
            try{a=new JSONArray(line);}catch(JSONException ex){continue;} // May end during an interrupted write.
            if(a.length()<11)continue;
            int k=a.getInt(3);
            if(k<0||k>=KEYS.length)throw new IOException("任务编号异常");
            long last=a.getLong(0),net=a.getLong(1);
            String type=a.getString(5),detail=a.optString(6);
            seq++;
            if(s!=null)s.event(seq,last,net,k,type,detail);
            else out.row(new Object[]{code,seq,sec(last),sec(net),a.isNull(2)?null:sec(a.getLong(2)),KEYS[k],a.optString(4),type,detail,
                a.opt(7),a.opt(8),a.opt(9),a.optString(10)});
        }
    }
    void save(Context context,File dest)throws IOException{
        write(context.getAssets().open("template.xlsx"),dest);
    }
    void write(InputStream template,File dest)throws IOException{
        XlsxRows.save(template,dest,(n,out)->{
            if(n==13){for(EventStream e:events)e.write(out);}
            else if(n==2){for(Group g:groups.values())out.row(g.values());}
            else if(n==12){for(Issue i:issues.values())out.row(i.values());}
            else for(Object[] values:tabs.get(n))out.row(values);
        });
    }
    private static double sec(long ms){return ms/1000.0;}
    private static String yes(boolean b){return b?"是":"否";}
    private static String taskName(int k){return KEYS[k]+" "+NAMES[k];}
    private static String join(JSONArray a){
        List<String> items=new ArrayList<>();
        if(a!=null)for(int i=0;i<a.length();i++)items.add(a.optString(i));
        return String.join("、",items);
    }
    private static class Recovery {
        String kind="",detail="",action="",proof="";
        long at=-1,net=-1,first=-1,done=-1;
        int helped,tech,unknown;
    }
    private static class Task {
        long start=-1,end=-1,startNet,paused,reopened,firstMs=-1,hitMs=-1;
        boolean reading;
        Integer rating,confidence;
        int helps,tech,unknown,briefHelps,clicks,changes,corrections,undos;
        int back,search,filter,deviations,fixed,checks,trust,stallSearch,stallOpen,combined;
        String result="未开始",grade="",review="",missing="",self="",needed="",entry="",first="",summary="",notes="";
        final Set<String> products=new HashSet<>(),nodes=new HashSet<>();
        final Map<String,Integer> issues=new LinkedHashMap<>();
        final Recovery rec=new Recovery();
        void issue(String text){issues.put(text,issues.getOrDefault(text,0)+1);}
        boolean independent(){return grade.equals("A")&&helps==0&&unknown==0;}
        boolean started(){return start>=0;}
        boolean active(){return started()&&end<0;}
        double duration(){return sec(Math.max(0,end-start-paused-reopened));}
    }
    private static class Group {
        final List<String> id;
        final List<Double> times=new ArrayList<>();
        final int[] grades=new int[5];
        int n,stopped,pending,tech;
        Group(List<String> id){this.id=id;}
        void add(Task t){
            n++;
            if(t.independent())times.add(t.duration());
            if(!t.review.isEmpty())pending++;
            if(t.tech>0)tech++;
            if(t.grade.isEmpty())stopped++;else grades[t.grade.charAt(0)-'A']++;
        }
        Object[] values(){
            Collections.sort(times);
            int count=times.size();
            return new Object[]{id.get(0),id.get(1),id.get(2),n,count,n==0?null:(double)count/n,
                grades[0],grades[1],grades[2],grades[3],grades[4],stopped,pending,tech,
                count==0?null:(times.get((count-1)/2)+times.get(count/2))/2,id.get(3),
                count==0?null:times.get(0),count==0?null:times.get(count-1)};
        }
    }
    private final class Issue {
        final List<String> id;
        final List<String> people=new ArrayList<>();
        int total,repeated;
        Issue(List<String> id){this.id=id;}
        void add(String code,int times){people.add(code);total+=times;if(times>1)repeated++;}
        Object[] values(){
            String ids=String.join("、",people);
            if(ids.length()>32000)ids=ids.substring(0,31999)+"…详见事件";
            int n=groups.get(id.subList(0,4)).n;
            return new Object[]{id.get(0),id.get(1),id.get(2),id.get(4),people.size(),total,repeated,ids,
                null,null,null,null,id.get(3),n,n==0?null:(double)people.size()/n};
        }
    }
    private final class Session {
        final List<List<Object[]>> data=blank();
        final Task[] tasks=new Task[NAMES.length];
        final JSONObject meta;
        final String code,batch,version,variant;
        final boolean recorded;
        String status="意外中止",reason="",pausePhase="";
        boolean signal;
        int seq,pauseTask,reminders;
        long last,net,pauseStart=-1;
        JSONObject explore;
        final Object[] sus=new Object[15];
        Double score;
        Session(JSONObject meta,boolean recorded)throws JSONException,IOException{
            this.meta=meta;this.recorded=recorded;
            code=meta.getString("code");
            if(!code.matches("Q[A-F0-9]{10}"))throw new IOException("匿名编号异常");
            batch=meta.optString("batch","未分批");
            version=meta.optString("version","");
            if(!version.startsWith("4.4."))throw new IOException("日志与当前题本不匹配");
            variant=meta.optString("variant","X");
            for(int i=0;i<tasks.length;i++)tasks[i]=new Task();
        }
        void row(int n,Object... values){data.get(n).add(values);}
        void event(int seq,long last,long net,int k,String type,String detail)throws JSONException{
            this.seq=seq;this.last=last;this.net=net;
            Task t=tasks[k];
            boolean acting=t.active()&&pauseStart<0;
            switch(type){
                case "阅读任务":t.reading=true;break;
                case "任务开始":t.reading=false;t.startNet=net;t.start=last;t.result="中止";break;
                case "任务限时":
                    t.reading=false;
                    if(t.active()){t.end=last;t.self="任务限时";t.result="限时中止";}
                    break;
                case "任务成功":case "任务放弃":case "提交未达标":
                    t.reading=false;t.end=last;t.needed=detail;
                    boolean quit=type.equals("任务放弃");
                    t.self=quit?"放弃":k<=3?"自动判定":"自行提交";
                    if(k<=3)t.result=quit?"放弃":"教学完成";
                    else {
                        if(quit)t.grade="E";
                        if(t.grade.isEmpty()){t.result="待复核";t.review="缺少等级事件";}
                        else t.result=GRADES[t.grade.charAt(0)-'A'];
                    }
                    break;
                case "撤销教学完成":
                    if(k<=3&&t.end>=0){
                        t.reopened+=Math.max(0,last-t.end);t.end=-1;t.result="中止";t.self=t.needed="";t.rating=null;
                    }
                    break;
                case "收音检查":if(detail.contains("检测到麦克风输入"))signal=true;break;
                case "起点":t.entry=detail;break;
                case "查阅信誉":if(acting)t.trust++;break;
                case "集市搜索":if(acting)t.stallSearch++;break;
                case "毕业集市":if(acting&&(detail.startsWith("focus:")||detail.startsWith("visit:")))t.stallOpen++;break;
                case "同摊预约":if(acting)t.combined++;break;
                case "完成把握":t.confidence=Integer.valueOf(detail);break;
                case "终点证据":t.summary=detail;break;
                case "首次达标":if(acting&&t.hitMs<0)t.hitMs=net-t.startNet;break;
                case "返回":if(acting)t.back++;break;
                case "提交检索":if(acting)t.search++;break;
                case "层级筛选":if(acting)t.filter++;break;
                case "打开商品":if(acting)t.products.add(detail.split("｜")[0]);break;
                case "关键偏差":if(acting){t.deviations++;t.issue("偏差 · "+detail);}break;
                case "偏差修正":if(acting)t.fixed++;break;
                case "校验拦截":if(acting){t.checks++;t.issue("拦截 · "+detail);}break;
                case "功能操作":if(acting&&t.firstMs<0){t.first=detail;t.firstMs=net-t.startNet;}break;
                case "点击":if(acting)t.clicks++;break;
                case "字段提交":if(acting)t.changes++;break;
                case "引导节点":if(acting)t.nodes.add(detail);break;
                case "偏离提示":if(acting)t.corrections++;break;
                case "引导回退":if(acting)t.undos++;break;
                case "暂停":
                    pauseStart=last;pauseTask=k;reason=detail;
                    pausePhase=k==0?"全程":t.reading?"读题":acting?"操作":"评分";
                    break;
                case "继续":if(pauseStart>=0)resume(detail);break;
                case "难易度":t.rating=Integer.valueOf(detail);break;
                case "困难反馈":t.notes=detail;row(9,code,taskName(k),"题后",t.rating,"哪里最让你犹豫？",detail,null);break;
                case "功能反馈":{
                    JSONObject item=new JSONObject(detail);
                    JSONArray features=item.optJSONArray("features");
                    String note=item.optString("note");
                    int num=features==null?0:features.length();
                    row(10,code,item.optInt("round"),item.optInt("index"),item.optString("id")+" "+item.optString("title"),
                        item.optString("summary"),join(item.optJSONArray("all")),num>0||!note.isEmpty()?"建议改进":"未标记",join(features),num,note);
                    for(int i=4;i<KEYS.length;i++)if(KEYS[i].equals(item.optString("id"))){
                        for(int j=0;j<num;j++)tasks[i].issue("自报 · "+features.optString(j));
                    }
                    break;
                }
                case "最终建议":row(9,code,"整体","题后",null,"还有其他想法吗？",detail,null);break;
                case "结束":status=detail;break;
                case "出声提醒":if(!detail.contains("已关闭"))reminders++;break;
                case "探索结束":explore=new JSONObject(detail);break;
                case "SUS作答":{
                    JSONArray answers=new JSONObject(detail).getJSONArray("answers");
                    int n=0,total=0;
                    for(int i=0;i<10;i++){
                        int answer=answers.optInt(i,0);
                        sus[i+3]=null;
                        if(answer<1||answer>5)continue;
                        n++;total+=(i%2==0?answer-1:5-answer);sus[i+3]=answer;
                    }
                    score=n==10?2.5*total:null;
                    sus[1]=score;sus[2]=n;break;
                }
                case "情境追问":{
                    JSONObject q=new JSONObject(detail);
                    row(9,code,q.optString("id"),"情境追问",null,q.optString("question"),q.optString("answer"),q.optString("trigger"));break;
                }
                case "分级判定":{
                    JSONObject g=new JSONObject(detail);
                    if(g.optString("grade").matches("[A-E]"))t.grade=g.optString("grade");
                    t.review=g.optString("review");t.missing=join(g.optJSONArray("missing"));
                    break;
                }
                case "异常发生":case "开始恢复":case "恢复完成":{
                    if(!acting)break;
                    JSONObject m=new JSONObject(detail);
                    Recovery r=t.rec;
                    if(type.equals("异常发生")&&r.at<0){
                        r.at=last;r.net=net;r.kind=m.optString("kind");r.detail=m.optString("detail");
                    }else if(r.at>=0&&type.equals("开始恢复")&&r.first<0){
                        r.first=net-r.net;r.action=m.optString("detail");
                    }else if(r.at>=0&&type.equals("恢复完成")&&r.done<0){
                        r.done=net-r.net;r.proof=m.optString("detail");
                    }
                    break;
                }
            }
        }

        void resume(String detail){
            String[] parts=detail.split("｜",2);
            String how=parts[0];
            boolean guided=how.equals("仅重述任务")||how.equals("操作提示"),
                technical=how.equals("技术协助")||how.equals("设备故障"),
                unknown=!guided&&!technical&&!how.equals("未获帮助");
            boolean brief=pausePhase.equals("读题"),doing=pausePhase.equals("操作");
            Task t=tasks[pauseTask];
            if(doing)t.paused+=Math.max(0,last-pauseStart);
            if(doing||brief){
                if(guided){t.helps++;if(brief)t.briefHelps++;}
                if(technical)t.tech++;
                if(unknown)t.unknown++;
                Recovery r=t.rec;
                if(doing&&r.at>=0&&r.done<0){
                    if(guided)r.helped++;
                    if(technical)r.tech++;
                    if(unknown)r.unknown++;
                }
            }
            row(8,code,KEYS[pauseTask],pausePhase,sec(pauseStart),sec(last),sec(last-pauseStart),reason,how,
                parts.length>1?parts[1]:"",!(doing||brief)?"题外":unknown?"未确认":yes(guided));
            pauseStart=-1;
        }
        void finish()throws IOException{
            if(seq==0)throw new IOException("无可导出的事件");
            if(pauseStart>=0)resume("未确认｜中止时仍在暂停");
            int started=0,complete=0,independent=0,review=0;
            for(int index=0;index<ORDER.length;index++){
                int k=ORDER[index];
                String name=taskName(k),block=index<3?"教学":index<7?"正式一":"正式二";
                Task t=tasks[k];boolean begun=t.started(),formal=k>3;
                if(t.active()){t.end=last;t.self=status;t.grade="";}
                if(formal&&begun){
                    started++;
                    if(t.grade.equals("A"))complete++;
                    if(t.independent())independent++;
                    if(!t.review.isEmpty())review++;
                    if(t.helps>0)t.issues.put("主试指导",t.helps);
                    if(t.confidence!=null&&t.confidence>=4&&!t.grade.equals("A")&&!t.grade.equals("E")&&!t.grade.isEmpty())t.issue("高把握但未完全达标");
                    if(!t.missing.isEmpty()&&!t.grade.equals("E"))t.issue("终点遗漏 · "+t.missing);
                    row(11,code,name,t.grade,t.review,t.missing,t.summary,null,null,null);
                }
                if(formal){
                    List<String> key=Arrays.asList(name,batch,status,version);
                    Group group=groups.computeIfAbsent(key,Group::new);
                    if(begun)group.add(t);
                    for(Map.Entry<String,Integer> item:t.issues.entrySet()){
                        List<String> keyIssue=Arrays.asList(name,batch,status,version,item.getKey());
                        issues.computeIfAbsent(keyIssue,Issue::new).add(code,item.getValue());
                    }
                }
                if(k==4||k==5){
                    Recovery r=t.rec;boolean triggered=r.at>=0;
                    row(6,code,KEYS[k],triggered?r.kind:k==4?"面交改期":"发布中断",
                        !begun?"未开始":!triggered?"未触发":r.done>=0?"已恢复":t.grade.isEmpty()?"中止时未恢复":"未恢复",
                        triggered?sec(r.at):null,r.first<0?null:sec(r.first),r.done<0?null:sec(r.done),triggered?r.helped:null,
                        r.detail,r.action,r.proof,triggered?r.tech:null,triggered?r.unknown:null);
                }
                String result=t.result;
                if(t.grade.equals("A"))result=t.independent()?"独立完成":t.helps>0?"有助完成":"帮助待核";
                boolean hasHelp=begun||t.helps+t.tech+t.unknown>0;
                row(3,code,name,result,t.grade,t.review,begun?sec(t.start):null,begun?sec(t.end):null,begun?sec(t.end-t.start):null,
                    begun?sec(t.paused):null,begun?t.duration():null,hasHelp?t.helps:null,hasHelp?t.tech:null,
                    hasHelp?t.unknown:null,hasHelp?t.briefHelps:null,begun?t.clicks:null,begun?t.changes:null,t.rating,t.notes,
                    begun&&!formal?t.nodes.size():null,begun&&!formal?t.corrections:null,begun&&!formal?t.undos:null,
                    block,index+1,t.self,t.confidence,begun&&formal?t.deviations:null,begun&&formal?t.fixed:null,
                    t.hitMs<0?null:sec(t.hitMs),t.summary,begun?sec(t.reopened):null,batch,version);
                row(4,code,KEYS[k],variant,block,index+1,t.first,t.firstMs<0?null:sec(t.firstMs),
                    begun?t.search:null,begun?t.filter:null,begun?t.products.size():null,begun?t.back:null,
                    begun&&formal?t.checks:null,t.hitMs<0?null:sec(t.hitMs),result,t.needed,t.summary,t.entry,
                    begun?t.trust:null,begun?t.stallSearch:null,begun?t.stallOpen:null,begun?t.combined:null);
            }
            row(1,code,batch,status,version,meta.optString("date"),sec(last),sec(net),started,complete,independent,score,review,
                recorded?code+".mp4":meta.optBoolean("av")?"录制异常":"仅日志",
                recorded?(signal?"检测到输入":"需复听"):"无录像",sec(last-net),seq,"本地日志",variant,
                yes(meta.optBoolean("consent")),yes(meta.optBoolean("screen")),yes(meta.optBoolean("audio")),
                meta.optString("system"),reminders,meta.optString("experience"));
            JSONArray found=explore==null?null:explore.optJSONArray("functions");
            row(5,code,meta.optString("experience"),meta.optString("platform"),meta.optString("role"),meta.optString("alertExp"),
                meta.optString("lockerExp"),explore==null?null:explore.opt("seconds"),explore==null?null:explore.optString("first"),
                found==null?null:found.length(),join(found),explore==null?null:explore.optString("note"),reminders);
            sus[0]=code;sus[13]=batch;sus[14]=status;
            row(7,sus);
        }
    }
}


