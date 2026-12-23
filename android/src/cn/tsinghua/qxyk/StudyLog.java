package cn.tsinghua.qxyk;

import android.os.SystemClock;
import org.json.*;
import java.io.*;
import java.util.*;
import java.nio.charset.StandardCharsets;

/** A monotonic clock, independent of the web page and device wall clock. */
final class StudyLog {
    final File folder, movie, journal;
    final String code;
    final boolean av;
    private final long zero;
    private long pausedAt = -1, hiddenAt = -1, paused, hidden;
    private int task;
    private String page = "出声练习";
    private PrintWriter log;
    private boolean closed;

    StudyLog(File root, String code, JSONObject profile, boolean av) throws Exception {
        this.code=code;
        this.av=av;
        folder=new File(root,code);
        if (!folder.isDirectory()) throw new IOException("无法创建记录目录");
        movie=new File(folder,code+".mp4");
        journal=new File(folder,"timeline.jsonl");
        log=new PrintWriter(new OutputStreamWriter(new FileOutputStream(journal),StandardCharsets.UTF_8),true);
        profile.put("code",code).put("av",av).put("system","Android "+android.os.Build.VERSION.RELEASE+" / API "+android.os.Build.VERSION.SDK_INT).put("date",new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss Z",Locale.ROOT).format(new Date()));
        log.println(profile);
        zero=SystemClock.elapsedRealtime();
        add("开始","完成知情同意",null,null,null,0);
    }
    synchronized long now(){return SystemClock.elapsedRealtime()-zero;}
    synchronized void mark(String type,String detail){
        if(closed)return;
        if(type.equals("页面"))page=detail;
        add(type,detail,null,null,null,now());
    }
    synchronized void stage(int id,String name,String type,String detail){
        task=id;
        page=name;
        mark(type,detail);
    }
    synchronized void gesture(String type,String detail,int x,int y,long duration){
        if(!closed)add(type,detail,x,y,duration/1000.0,now());
    }
    synchronized void pause(String reason){
        if(closed||pausedAt>=0)return;
        pausedAt=now();
        add("暂停",reason,null,null,null,pausedAt);
    }
    synchronized long netNow(){return (pausedAt<0?now():pausedAt)-paused;}
    synchronized boolean isPaused(){return pausedAt>=0;}
    synchronized void resume(String help,String note){
        if(closed||pausedAt<0||hiddenAt>=0)return;
        long t=now(),delta=t-pausedAt;
        paused+=delta;
        pausedAt=-1;
        add("继续",help+"｜"+note,null,null,delta/1000.0,t);
    }
    synchronized void visibility(boolean visible){
        if(closed)return;
        if(!visible && hiddenAt<0){
            pause("离开应用或失焦");
            hiddenAt=now();
            mark("停止采集","系统遮挡或进入后台");
        }else if(visible && hiddenAt>=0){
            long delta=now()-hiddenAt;
            hidden+=delta;
            hiddenAt=-1;
            add("返回前台","等待继续",null,null,delta/1000.0,now());
        }
    }
    synchronized void finish(String result){
        if(closed)return;
        if(pausedAt>=0)resume("未确认","结束时仍在暂停");
        mark("结束",result);
        closed=true;
        log.close();
    }
    private void add(String type,String detail,Integer x,Integer y,Double duration,long t){
        long net=t-paused-(pausedAt<0?0:t-pausedAt);
        long video=t-hidden-(hiddenAt<0?0:t-hiddenAt);
        JSONArray data=new JSONArray();
        data.put(t).put(net).put(av?video:JSONObject.NULL).put(task).put(page).put(type).put(detail)
            .put(x).put(y).put(duration).put(hiddenAt>=0?"离开应用":pausedAt>=0?"已暂停":"进行中");
        log.println(data.toString());
    }
}
